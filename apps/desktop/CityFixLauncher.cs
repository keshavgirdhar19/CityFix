using System;
using System.Diagnostics;
using System.IO;
using System.Net.Sockets;
using System.Threading;
using System.Windows.Forms;

namespace CityFix {
    public class Program {
        [STAThread]
        public static void Main(string[] args) {
            string baseDir = Path.GetDirectoryName(Application.ExecutablePath);
            string projectDir = Directory.Exists(Path.Combine(baseDir, "apps")) ? baseDir : @"D:\project";

            // Check if desktop server is already running on port 1420
            bool isPortOpen = false;
            try {
                using (var client = new TcpClient()) {
                    var result = client.BeginConnect("127.0.0.1", 1420, null, null);
                    isPortOpen = result.AsyncWaitHandle.WaitOne(800);
                }
            } catch {}

            Process serverProcess = null;
            if (!isPortOpen) {
                // Launch desktop backend silently
                serverProcess = new Process();
                serverProcess.StartInfo.FileName = "cmd.exe";
                serverProcess.StartInfo.Arguments = "/c npm run dev:desktop:ui";
                serverProcess.StartInfo.WorkingDirectory = projectDir;
                serverProcess.StartInfo.WindowStyle = ProcessWindowStyle.Hidden;
                serverProcess.StartInfo.CreateNoWindow = true;
                serverProcess.Start();

                // Wait up to 6 seconds for port to open
                for (int i = 0; i < 12; i++) {
                    Thread.Sleep(500);
                    try {
                        using (var client = new TcpClient()) {
                            var res = client.BeginConnect("127.0.0.1", 1420, null, null);
                            if (res.AsyncWaitHandle.WaitOne(400)) {
                                break;
                            }
                        }
                    } catch {}
                }
            }

            // Launch native standalone application window (Chromium WebView runtime)
            string edgePath = @"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe";
            if (!File.Exists(edgePath)) {
                edgePath = @"C:\Program Files\Microsoft\Edge\Application\msedge.exe";
            }

            Process appWindow = new Process();
            if (File.Exists(edgePath)) {
                appWindow.StartInfo.FileName = edgePath;
                appWindow.StartInfo.Arguments = "--app=http://localhost:1420 --window-size=1380,880 --app-id=CityFixDesktop --user-data-dir=\"" + Path.Combine(projectDir, ".cityfix-profile") + "\"";
            } else {
                appWindow.StartInfo.FileName = "http://localhost:1420";
            }
            appWindow.Start();

            // Wait until the user closes the app window, then terminate background server if we started it
            if (serverProcess != null && !serverProcess.HasExited) {
                appWindow.WaitForExit();
                try {
                    serverProcess.Kill();
                } catch {}
            }
        }
    }
}
