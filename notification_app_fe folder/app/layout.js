import './globals.css';

export const metadata = {
  title: 'Campus Notifications',
  description: 'Responsive notifications dashboard with all notifications and priority inbox views.'
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
