import { ACCENT, BORDER, FONT_DISPLAY, INK, MUTED } from '../theme';

// TODO (belum wired ke API): GET /patients/me/invoices — belum ada endpoint-nya
// (modul Billing masih stub), jadi daftar di bawah selalu kosong dulu.

type Invoice = { code: string; clinic: string; total: number; status: string };
const INVOICES: Invoice[] = [];

const STATUS_LABEL: Record<string, string> = { PAID: 'Lunas', UNPAID: 'Belum Dibayar' };
const STATUS_COLOR: Record<string, string> = { PAID: ACCENT, UNPAID: '#C0392B' };

function formatIdr(value: number) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value);
}

export default function InvoicePage() {
  return (
    <div>
      <p style={{ fontSize: '0.75rem', letterSpacing: '0.15em', textTransform: 'uppercase', fontWeight: 600, color: MUTED, margin: '0 0 0.25rem' }}>
        Kasir & Billing
      </p>
      <h1 style={{ fontFamily: FONT_DISPLAY, fontSize: '1.5rem', fontWeight: 700, color: INK, margin: '0 0 1.5rem' }}>
        Invoice
      </h1>

      <div style={{ background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 16, overflow: 'hidden', maxWidth: 640 }}>
        {INVOICES.length === 0 ? (
          <p style={{ margin: 0, padding: '1.5rem', textAlign: 'center', color: MUTED, fontSize: '0.875rem' }}>
            Belum ada invoice.
          </p>
        ) : (
          INVOICES.map((inv, i) => (
            <div
              key={inv.code}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
                padding: '1.1rem 1.5rem',
                borderTop: i === 0 ? 'none' : `1px solid ${BORDER}`,
              }}
            >
              <div>
                <p style={{ fontWeight: 600, color: INK, fontSize: '0.9375rem', margin: '0 0 0.25rem' }}>{inv.code}</p>
                <p style={{ color: MUTED, fontSize: '0.8125rem', margin: 0 }}>{inv.clinic}</p>
              </div>
              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <p style={{ fontWeight: 700, color: INK, fontSize: '0.9375rem', margin: '0 0 0.35rem' }}>{formatIdr(inv.total)}</p>
                <span
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    padding: '0.3rem 0.7rem',
                    borderRadius: 999,
                    color: STATUS_COLOR[inv.status] ?? MUTED,
                    background: `${STATUS_COLOR[inv.status] ?? MUTED}1A`,
                  }}
                >
                  {STATUS_LABEL[inv.status] ?? inv.status}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
