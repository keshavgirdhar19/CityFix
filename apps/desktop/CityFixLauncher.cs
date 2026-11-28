using System;
using System.Diagnostics;
using System.IO;
using System.Windows.Forms;

namespace CityFix {
    public class Program {
        [STAThread]
        public static void Main(string[] args) {
            string baseDir = Path.GetDirectoryName(Application.ExecutablePath);
            string deployExe = Path.Combine(baseDir, "deploy", "CityFix.exe");
            string standaloneExe = Path.Combine(baseDir, "deploy", "CityFix-Standalone-Windows", "CityFix.exe");

            string targetExe = File.Exists(deployExe) ? deployExe : standaloneExe;
            if (!File.Exists(targetExe)) {
                MessageBox.Show(
                    "Standalone CityFix Desktop binary not found at:\n" + deployExe,
                    "CityFix Desktop",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
                return;
            }

            Process p = new Process();
            p.StartInfo.FileName = targetExe;
            p.StartInfo.WorkingDirectory = Path.GetDirectoryName(targetExe);
            p.Start();
        }
    }
}
