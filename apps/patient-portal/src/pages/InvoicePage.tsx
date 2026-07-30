import { useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { ACCENT, BORDER, FONT_DISPLAY, INK, MUTED } from '../theme';

// Sudah tersambung ke GET /invoices/me sungguhan (modul Billing) — daftar tagihan pasien LINTAS
// klinik (identitas pasien global). Invoice muncul di sini otomatis begitu Farmasi selesai
// dispense resep (atau langsung setelah konsultasi kalau tidak ada resep obat sama sekali).

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

interface InvoiceItem {
  category: 'CONSULTATION' | 'PROCEDURE' | 'MEDICINE';
  description: string;
  quantity: number;
  subtotal: number;
  coveredBy: 'BPJS' | 'INSURANCE' | null;
}

interface Invoice {
  id: string;
  invoiceCode: string;
  clinic: string | null;
  items: InvoiceItem[];
  totalAmount: number;
  status: 'UNPAID' | 'PARTIALLY_PAID' | 'PAID';
}

const STATUS_LABEL: Record<Invoice['status'], string> = { UNPAID: 'Belum Dibayar', PARTIALLY_PAID: 'Sebagian', PAID: 'Lunas' };
const STATUS_COLOR: Record<Invoice['status'], string> = { UNPAID: '#C0392B', PARTIALLY_PAID: '#C0392B', PAID: ACCENT };

function formatIdr(value: number) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value);
}

export default function InvoicePage() {
  const { accessToken } = useAuth();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    async function load() {
      setLoading(true);
      setLoadError('');
      try {
        const res = await fetch(`${API_URL}/invoices/me`, { headers: { Authorization: `Bearer ${accessToken}` } });
        if (!res.ok) throw new Error('Gagal memuat invoice');
        setInvoices(await res.json());
      } catch (err) {
        setLoadError(err instanceof Error ? err.message : 'Gagal memuat invoice');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [accessToken]);

  return (
    <div>
      <p style={{ fontSize: '0.75rem', letterSpacing: '0.15em', textTransform: 'uppercase', fontWeight: 600, color: MUTED, margin: '0 0 0.25rem' }}>
        Kasir & Billing
      </p>
      <h1 style={{ fontFamily: FONT_DISPLAY, fontSize: '1.5rem', fontWeight: 700, color: INK, margin: '0 0 1.5rem' }}>
        Invoice
      </h1>

      {loadError && (
        <p style={{ color: '#C0392B', fontSize: '0.875rem', fontWeight: 600, margin: '0 0 1rem' }}>{loadError}</p>
      )}

      <div style={{ background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 16, overflow: 'hidden', maxWidth: 640 }}>
        {loading ? (
          <p style={{ margin: 0, padding: '1.5rem', textAlign: 'center', color: MUTED, fontSize: '0.875rem' }}>
            Memuat...
          </p>
        ) : invoices.length === 0 ? (
          <p style={{ margin: 0, padding: '1.5rem', textAlign: 'center', color: MUTED, fontSize: '0.875rem' }}>
            Belum ada invoice.
          </p>
        ) : (
          invoices.map((inv, i) => (
            <div
              key={inv.id}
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
                <p style={{ fontWeight: 600, color: INK, fontSize: '0.9375rem', margin: '0 0 0.25rem' }}>{inv.invoiceCode}</p>
                <p style={{ color: MUTED, fontSize: '0.8125rem', margin: '0 0 0.15rem' }}>{inv.clinic}</p>
                <p style={{ color: MUTED, fontSize: '0.8125rem', margin: 0 }}>
                  {inv.items.map((it) => it.description).join(', ')}
                </p>
              </div>
              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <p style={{ fontWeight: 700, color: INK, fontSize: '0.9375rem', margin: '0 0 0.35rem' }}>{formatIdr(inv.totalAmount)}</p>
                <span
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    padding: '0.3rem 0.7rem',
                    borderRadius: 999,
                    color: STATUS_COLOR[inv.status],
                    background: `${STATUS_COLOR[inv.status]}1A`,
                  }}
                >
                  {STATUS_LABEL[inv.status]}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
