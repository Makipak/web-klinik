// TODO (belum wired ke API): GET /patients/me/invoices

const MOCK_INVOICES = [
  { code: 'INV-KSJY-20260620-0001', clinic: 'Klinik Sehat Jaya', total: 175000, status: 'PAID' },
  { code: 'INV-KMU-20260502-0004', clinic: 'Klinik Medika Utama', total: 250000, status: 'PAID' },
];

function formatIdr(value: number) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value);
}

export default function InvoicePage() {
  return (
    <div>
      <h1>Invoice</h1>
      <table style={{ width: '100%', borderCollapse: 'collapse', maxWidth: 640 }}>
        <thead>
          <tr style={{ textAlign: 'left', borderBottom: '2px solid #ddd' }}>
            <th style={{ padding: '0.5rem 0' }}>Kode Invoice</th>
            <th>Klinik</th>
            <th>Total</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {MOCK_INVOICES.map((inv) => (
            <tr key={inv.code} style={{ borderBottom: '1px solid #eee' }}>
              <td style={{ padding: '0.5rem 0' }}>{inv.code}</td>
              <td>{inv.clinic}</td>
              <td>{formatIdr(inv.total)}</td>
              <td>{inv.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
