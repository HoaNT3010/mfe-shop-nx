import 'bootstrap/dist/css/bootstrap.min.css';
import './template.css';

export const metadata = { title: 'Organic · Blog' };

// The blog zone renders its own header and footer. In a real project these
// would come from a shared UI package so they don't drift from the shop's.
export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;700&family=Open+Sans:ital,wght@0,400;0,700;1,400;1,700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <header className="border-bottom">
          <div className="container-lg d-flex align-items-center justify-content-between py-3">
            {/* Different zone: plain <a>, so going back to the shop is a full page load */}
            <a href="/"><img src="/blog/images/logo.svg" alt="Organic" /></a>
            <ul className="navbar-nav list-unstyled d-flex flex-row gap-4 mb-0 fw-bold text-uppercase">
              <li><a href="/" className="nav-link">Shop</a></li>
              <li><a href="/blog" className="nav-link text-primary">Blog</a></li>
            </ul>
            <span className="badge text-bg-light border">Blog zone · Next.js :4001</span>
          </div>
        </header>
        <main className="py-5">{children}</main>
        <footer className="py-4 border-top">
          <div className="container-lg d-flex flex-wrap justify-content-between small">
            <p className="mb-0">© 2024 Organic. All rights reserved.</p>
            <p className="mb-0">
              HTML Template by <a href="https://templatesjungle.com/">TemplatesJungle</a> Distributed By{' '}
              <a href="https://themewagon.com">ThemeWagon</a>
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
