import { exportComplaintsToCSV } from '@cityfix/shared';

export function exportDesktopCSV(complaints: any[], filename = 'cityfix_desktop_report.csv') {
  const csvData = exportComplaintsToCSV(complaints);
  const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function printDesktopReport(complaints: any[]) {
  const printWindow = window.open('', '_blank');
  if (!printWindow) return;

  const html = `
    <html>
      <head>
        <title>CityFix Official Municipal Report</title>
        <style>
          body { font-family: Segoe UI, sans-serif; padding: 24px; color: #1e293b; }
          h1 { color: #0f766e; border-bottom: 2px solid #0f766e; padding-bottom: 8px; }
          table { width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 12px; }
          th, td { border: 1px solid #cbd5e1; padding: 8px; text-align: left; }
          th { background: #f1f5f9; }
          .badge { padding: 2px 6px; border-radius: 4px; font-weight: bold; }
        </style>
      </head>
      <body>
        <h1>CityFix — Official Civic Incident & Resolution Report</h1>
        <p>Generated: ${new Date().toLocaleString()} | CityFix Central Governance Unit</p>
        <table>
          <thead>
            <tr>
              <th>Tracking ID</th>
              <th>Title</th>
              <th>Category</th>
              <th>Severity</th>
              <th>Status</th>
              <th>Ward</th>
              <th>Department</th>
            </tr>
          </thead>
          <tbody>
            ${complaints
              .map(
                c => `
              <tr>
                <td><strong>${c.tracking_id}</strong></td>
                <td>${c.title}</td>
                <td>${c.category}</td>
                <td>${c.severity}</td>
                <td>${c.status}</td>
                <td>${c.location?.ward || ''}</td>
                <td>${c.department_name || 'Triage'}</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </body>
    </html>
  `;

  printWindow.document.write(html);
  printWindow.document.close();
  printWindow.print();
}
