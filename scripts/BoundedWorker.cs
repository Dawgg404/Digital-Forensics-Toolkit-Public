// SPDX-License-Identifier: Apache-2.0

using System;
using System.ComponentModel;
using System.Diagnostics;
using System.IO;
using System.IO.Pipes;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Win32.SafeHandles;

namespace ToolkitChecks
{
    public sealed class WorkerResult
    {
        public int ExitCode { get; internal set; }
        public byte[] Stdout { get; internal set; }
        public byte[] Stderr { get; internal set; }
    }

    public static class BoundedWorker
    {
        public static WorkerResult Run(string executable, string[] arguments, string directory,
                                       int timeoutMs, int stdoutLimit, int stderrLimit)
        {
            if (!IsResolvedPath(executable) || !IsResolvedPath(directory))
                throw new ArgumentException("Use fully resolved executable and working directory paths.");
            if (timeoutMs <= 0 || stdoutLimit <= 0 || stderrLimit <= 0)
                throw new ArgumentOutOfRangeException("All worker limits must be positive.");

            var clock = Stopwatch.StartNew();
            using (var job = CreateWorkerJob())
            using (var input = new AnonymousPipeServerStream(PipeDirection.Out, HandleInheritability.Inheritable))
            using (var output = new AnonymousPipeServerStream(PipeDirection.In, HandleInheritability.Inheritable))
            using (var errors = new AnonymousPipeServerStream(PipeDirection.In, HandleInheritability.Inheritable))
            {
                var limits = new JobLimits();
                limits.Basic.LimitFlags = 0x2000; // KILL_ON_JOB_CLOSE
                Check(SetInformationJobObject(job, 9, ref limits, Marshal.SizeOf(limits)), "SetInformationJobObject");

                ProcessInfo info = StartSuspended(executable, arguments, directory, input, output, errors);
                using (var process = new SafeFileHandle(info.Process, true))
                using (var thread = new SafeFileHandle(info.Thread, true))
                {
                    if (!AssignProcessToJobObject(job, process))
                    {
                        int error = Marshal.GetLastWin32Error();
                        TerminateProcess(process, 1); // This instance is still suspended and has no descendants.
                        throw new Win32Exception(error, "AssignProcessToJobObject");
                    }

                    Task completed = null;
                    try
                    {
                        input.DisposeLocalCopyOfClientHandle();
                        output.DisposeLocalCopyOfClientHandle();
                        errors.DisposeLocalCopyOfClientHandle();
                        input.Dispose(); // The worker receives EOF on stdin.

                        var failure = new TaskCompletionSource<Exception>();
                        Task<byte[]> stdout = RunBlocking(() => Read(output, stdoutLimit, "stdout", failure));
                        Task<byte[]> stderr = RunBlocking(() => Read(errors, stderrLimit, "stderr", failure));
                        Task<int> exit = RunBlocking(() => ReadExitCode(process));
                        completed = Task.WhenAll(stdout, stderr, exit);
                        Check(ResumeThread(thread) != uint.MaxValue, "ResumeThread");

                        int remainingMs = (int)Math.Max(0, timeoutMs - clock.ElapsedMilliseconds);
                        int first = Task.WaitAny(new[] { failure.Task, completed }, remainingMs);
                        if (first == 0) throw failure.Task.Result;
                        if (first < 0) throw new TimeoutException("Worker exceeded its " + timeoutMs + " ms deadline.");
                        completed.GetAwaiter().GetResult();
                        if (failure.Task.IsCompleted) throw failure.Task.Result;
                        return new WorkerResult { ExitCode = exit.Result, Stdout = stdout.Result, Stderr = stderr.Result };
                    }
                    finally
                    {
                        // The unnamed job contains only this test's worker and its descendants.
                        TerminateJobObject(job, 1);
                        if (completed != null && !completed.IsCompleted)
                            ((IAsyncResult)completed).AsyncWaitHandle.WaitOne(2000);
                    }
                }
            }
        }

        private static bool IsResolvedPath(string path)
        {
            return Path.IsPathRooted(path) && string.Equals(Path.GetFullPath(path), path, StringComparison.OrdinalIgnoreCase);
        }

        private static SafeFileHandle CreateWorkerJob()
        {
            var job = CreateJobObject(IntPtr.Zero, null);
            if (job.IsInvalid) ThrowNative("CreateJobObject");
            return job;
        }

        private static Task<T> RunBlocking<T>(Func<T> work)
        {
            return Task.Factory.StartNew(work, CancellationToken.None, TaskCreationOptions.LongRunning, TaskScheduler.Default);
        }

        private static byte[] Read(Stream stream, int limit, string name, TaskCompletionSource<Exception> failure)
        {
            try
            {
                using (var result = new MemoryStream())
                {
                    var buffer = new byte[Math.Min(limit, 8192)];
                    int count;
                    while ((count = stream.Read(buffer, 0, buffer.Length)) != 0)
                    {
                        if (count > limit - result.Length)
                            throw new IOException("Worker exceeded its " + name + " limit of " + limit + " bytes.");
                        result.Write(buffer, 0, count);
                    }
                    return result.ToArray();
                }
            }
            catch (Exception error)
            {
                failure.TrySetResult(error);
                return null;
            }
        }

        private static int ReadExitCode(SafeFileHandle process)
        {
            Check(WaitForSingleObject(process, uint.MaxValue) == 0, "WaitForSingleObject");
            uint exitCode;
            Check(GetExitCodeProcess(process, out exitCode), "GetExitCodeProcess");
            return unchecked((int)exitCode);
        }

        private static ProcessInfo StartSuspended(string executable, string[] arguments, string directory,
                                                  AnonymousPipeServerStream input, AnonymousPipeServerStream output,
                                                  AnonymousPipeServerStream errors)
        {
            var commandLine = new StringBuilder(QuoteArgument(executable));
            foreach (string argument in arguments) commandLine.Append(' ').Append(QuoteArgument(argument));
            IntPtr capacity = IntPtr.Zero;
            InitializeProcThreadAttributeList(IntPtr.Zero, 1, 0, ref capacity);
            if (capacity == IntPtr.Zero) ThrowNative("InitializeProcThreadAttributeList size");

            IntPtr list = Marshal.AllocHGlobal(capacity);
            IntPtr handles = Marshal.AllocHGlobal(3 * IntPtr.Size);
            bool initialized = false;
            try
            {
                Check(InitializeProcThreadAttributeList(list, 1, 0, ref capacity), "InitializeProcThreadAttributeList");
                initialized = true;
                var startup = new StartupInfoEx();
                startup.List = list;
                startup.Info.Size = Marshal.SizeOf(startup);
                startup.Info.Flags = 0x100; // STARTF_USESTDHANDLES
                startup.Info.Input = input.ClientSafePipeHandle.DangerousGetHandle();
                startup.Info.Output = output.ClientSafePipeHandle.DangerousGetHandle();
                startup.Info.Errors = errors.ClientSafePipeHandle.DangerousGetHandle();
                Marshal.WriteIntPtr(handles, 0, startup.Info.Input);
                Marshal.WriteIntPtr(handles, IntPtr.Size, startup.Info.Output);
                Marshal.WriteIntPtr(handles, 2 * IntPtr.Size, startup.Info.Errors);
                Check(UpdateProcThreadAttribute(list, 0, (IntPtr)0x20002, handles, (IntPtr)(3 * IntPtr.Size),
                                                IntPtr.Zero, IntPtr.Zero), "UpdateProcThreadAttribute handle list");

                const uint Flags = 0x08000000 | 0x00080000 | 4; // No window, extended startup info, suspended.
                ProcessInfo info;
                Check(CreateProcess(executable, commandLine, IntPtr.Zero, IntPtr.Zero, true, Flags,
                                    IntPtr.Zero, directory, ref startup, out info), "CreateProcess");
                return info;
            }
            finally
            {
                if (initialized) DeleteProcThreadAttributeList(list);
                Marshal.FreeHGlobal(handles);
                Marshal.FreeHGlobal(list);
            }
        }

        private static string QuoteArgument(string argument)
        {
            if (argument.IndexOf('\0') >= 0) throw new ArgumentException("Worker arguments cannot contain NUL.");
            var quoted = new StringBuilder("\"");
            int slashes = 0;
            foreach (char character in argument)
            {
                if (character == '\\') { slashes++; continue; }
                quoted.Append('\\', character == '"' ? 2 * slashes + 1 : slashes);
                quoted.Append(character);
                slashes = 0;
            }
            return quoted.Append('\\', 2 * slashes).Append('"').ToString();
        }

        private static void Check(bool ok, string operation)
        {
            if (!ok) ThrowNative(operation);
        }

        private static void ThrowNative(string operation)
        {
            throw new Win32Exception(Marshal.GetLastWin32Error(), operation);
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct BasicJobLimits
        {
            public long ProcessTime, JobTime;
            public uint LimitFlags;
            public UIntPtr MinimumWorkingSet, MaximumWorkingSet;
            public uint ActiveProcessLimit;
            public UIntPtr Affinity;
            public uint PriorityClass, SchedulingClass;
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct JobLimits
        {
            public BasicJobLimits Basic;
            public ulong ReadOps, WriteOps, OtherOps, ReadBytes, WriteBytes, OtherBytes;
            public UIntPtr ProcessMemory, JobMemory, PeakProcessMemory, PeakJobMemory;
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct StartupInfo
        {
            public int Size;
            public IntPtr Reserved, Desktop, Title;
            public uint X, Y, XSize, YSize, XCount, YCount, FillAttribute, Flags;
            public ushort ShowWindow, ReservedSize;
            public IntPtr ReservedBytes, Input, Output, Errors;
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct StartupInfoEx
        {
            public StartupInfo Info;
            public IntPtr List;
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct ProcessInfo
        {
            public IntPtr Process, Thread;
            public uint ProcessId, ThreadId;
        }

        [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
        private static extern SafeFileHandle CreateJobObject(IntPtr attributes, string name);
        [DllImport("kernel32.dll", SetLastError = true)]
        private static extern bool SetInformationJobObject(SafeFileHandle job, int kind, ref JobLimits limits, int size);
        [DllImport("kernel32.dll", SetLastError = true)]
        private static extern bool AssignProcessToJobObject(SafeFileHandle job, SafeFileHandle process);
        [DllImport("kernel32.dll", SetLastError = true)]
        private static extern bool TerminateJobObject(SafeFileHandle job, uint code);
        [DllImport("kernel32.dll", SetLastError = true)]
        private static extern bool TerminateProcess(SafeFileHandle process, uint code);
        [DllImport("kernel32.dll", SetLastError = true)]
        private static extern uint ResumeThread(SafeFileHandle thread);
        [DllImport("kernel32.dll", SetLastError = true)]
        private static extern uint WaitForSingleObject(SafeFileHandle handle, uint timeout);
        [DllImport("kernel32.dll", SetLastError = true)]
        private static extern bool GetExitCodeProcess(SafeFileHandle process, out uint code);
        [DllImport("kernel32.dll", SetLastError = true)]
        private static extern bool InitializeProcThreadAttributeList(IntPtr list, int count, int flags, ref IntPtr size);
        [DllImport("kernel32.dll", SetLastError = true)]
        private static extern bool UpdateProcThreadAttribute(IntPtr list, uint flags, IntPtr attribute, IntPtr value,
                                                            IntPtr size, IntPtr previous, IntPtr returnedSize);
        [DllImport("kernel32.dll")]
        private static extern void DeleteProcThreadAttributeList(IntPtr list);
        [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
        private static extern bool CreateProcess(string executable, StringBuilder commandLine, IntPtr processAttributes,
                                                 IntPtr threadAttributes, bool inheritHandles, uint flags,
                                                 IntPtr environment, string directory, ref StartupInfoEx startup,
                                                 out ProcessInfo info);
    }
}
