import Navbar from '../components/Navbar';

export const metadata = {
  title: 'SIM-Klinik — Direktori Klinik',
  description: 'Cari poli, klinik, dan dokter di seluruh jaringan SIM-Klinik.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body style={{ margin: 0 }}>
        <Navbar />
        {children}
      </body>
    </html>
  );
}
