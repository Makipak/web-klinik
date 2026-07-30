import { Mail, Phone } from 'lucide-react';

const INK = '#1F2937';
const MUTED = '#6B7280';
const LABEL = '#9CA3AF';
const WHATSAPP = '#25D366';
const LINK_BLUE = '#2E8FE5';
const ACCENT = '#39B1D1';

function WhatsappIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.876 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" />
      <path d="M12.05 0C5.463 0 .102 5.361.1 11.949c0 2.105.55 4.16 1.596 5.973L0 24l6.223-1.632a11.94 11.94 0 0 0 5.822 1.483h.005c6.587 0 11.947-5.361 11.95-11.949a11.87 11.87 0 0 0-3.498-8.464A11.87 11.87 0 0 0 12.05 0zm0 21.822h-.004a9.887 9.887 0 0 1-5.037-1.378l-.36-.214-3.694.968.985-3.6-.235-.37a9.86 9.86 0 0 1-1.51-5.283c.002-5.45 4.437-9.884 9.859-9.884a9.81 9.81 0 0 1 6.982 2.892 9.81 9.81 0 0 1 2.888 6.994c-.002 5.45-4.437 9.885-9.874 9.885z" />
    </svg>
  );
}

function InstagramIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  );
}

function LinkedinIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.124 2.062 2.062 0 0 1 0 4.124zM7.114 20.452H3.558V9h3.556v11.452z" />
    </svg>
  );
}

const columns = [
  {
    title: 'MENU',
    links: [
      { label: 'Beranda', href: '/' },
      { label: 'Daftar Periksa', href: '/pasien' },
    ],
  },
  {
    title: 'ABOUT',
    links: [
      { label: 'Info', href: '/tentang' },
      { label: 'Blog Klinik', href: '/blog' },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="bg-white px-6 md:px-16 pt-14 pb-8">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-[1.4fr_repeat(3,1fr)] gap-10">
        {/* Brand block */}
        <div>
          <div className="w-16 h-16 rounded-xl flex items-center justify-center mb-4">
            <img src="/images/Logo.png" alt="SIM Klinik" className="h-14 w-14 object-contain" />
          </div>
          <p className="text-xl font-bold mb-3" style={{ color: INK }}>SIM Klinik</p>
          <p className="text-sm leading-relaxed mb-5" style={{ color: MUTED }}>
            Platform digital untuk booking jadwal, riwayat kunjungan, dan layanan klinik dalam satu tempat.
          </p>
          <a
            href="/partner"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg text-sm font-semibold text-white transition-opacity hover:opacity-90"
            style={{ background: ACCENT }}
          >
            Join Klinik
          </a>
        </div>

        {columns.map((col) => (
          <div key={col.title}>
            <p className="text-xs font-semibold tracking-wide mb-4" style={{ color: LABEL }}>{col.title}</p>
            <ul className="space-y-3">
              {col.links.map((link) => (
                <li key={link.label}>
                  <a href={link.href} className="text-[15px] hover:underline" style={{ color: INK }}>{link.label}</a>
                </li>
              ))}
            </ul>
          </div>
        ))}

        <div>
          <p className="text-xs font-semibold tracking-wide mb-4" style={{ color: LABEL }}>KONTAK</p>
          <ul className="space-y-3">
            <li>
              <a href="tel:+6280000000000" className="text-[15px] hover:underline flex items-center gap-1.5" style={{ color: INK }}>
                <Phone size={16} />Telp
              </a>
            </li>
            <li>
              <a href="https://wa.me/6280000000000" target="_blank" rel="noopener noreferrer" className="text-[15px] font-semibold underline flex items-center gap-1.5" style={{ color: WHATSAPP }}>
                <WhatsappIcon size={16} />WhatsApp
              </a>
            </li>
            <li>
              <a href="https://instagram.com/simklinik" target="_blank" rel="noopener noreferrer" className="text-[15px] underline flex items-center gap-1.5" style={{ color: LINK_BLUE }}>
                <InstagramIcon size={16} />Instagram
              </a>
            </li>
            <li>
              <a href="mailto:halo@simklinik.id" className="text-[15px] underline flex items-center gap-1.5" style={{ color: LINK_BLUE }}>
                <Mail size={16} />Email
              </a>
            </li>
            <li>
              <a href="https://linkedin.com/company/simklinik" target="_blank" rel="noopener noreferrer" className="text-[15px] underline flex items-center gap-1.5" style={{ color: LINK_BLUE }}>
                <LinkedinIcon size={16} />LinkedIn
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="max-w-7xl mx-auto border-t border-gray-200 mt-10 pt-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <p className="text-sm" style={{ color: MUTED }}>&copy; SIM-Klinik 2026. Seluruh hak cipta dilindungi.</p>
        <div className="flex items-center gap-6">
          <a href="/syarat-ketentuan" className="text-sm hover:underline" style={{ color: MUTED }}>Syarat dan Ketentuan</a>
          <a href="/kebijakan-privasi" className="text-sm hover:underline" style={{ color: MUTED }}>Kebijakan Privasi</a>
        </div>
      </div>
    </footer>
  );
}