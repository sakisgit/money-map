import { Suspense, lazy, useContext, useState } from "react";
import { Link } from "react-router-dom";
import Swal from "sweetalert2";
import { ThemeContext } from "../context/ThemeContext";
// Zenn loads the first time it is opened, not with every page.
const ZennChat = lazy(() => import("./ZennChat"));

// What gets shared: the app's own address (wherever it is hosted) and a short line.
const SHARE_TEXT = "Money Map: track your expenses, income and work hours in one place.";
const shareUrl = () => `${window.location.origin}/`;

// Brand icons as inline SVG (Font Awesome Free, CC BY 4.0), so the whole
// brands icon font isn't downloaded for four icons. Instagram has no way to
// share a link from a web page, so phones get the Share button instead.
const SHARE_TARGETS = [
  {
    label: "Facebook",
    href: (url) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
    icon: { viewBox: "0 0 320 512", path: "M80 299.3l0 212.7 116 0 0-212.7 86.5 0 18-97.8-104.5 0 0-34.6c0-51.7 20.3-71.5 72.7-71.5 16.3 0 29.4 .4 37 1.2l0-88.7C291.4 4 256.4 0 236.2 0 129.3 0 80 50.5 80 159.4l0 42.1-66 0 0 97.8 66 0z" },
  },
  {
    label: "X",
    href: (url) =>
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(SHARE_TEXT)}&url=${encodeURIComponent(url)}`,
    icon: { viewBox: "0 0 448 512", path: "M357.2 48L427.8 48 273.6 224.2 455 464 313 464 201.7 318.6 74.5 464 3.8 464 168.7 275.5-5.2 48 140.4 48 240.9 180.9 357.2 48zM332.4 421.8l39.1 0-252.4-333.8-42 0 255.3 333.8z" },
  },
  {
    label: "LinkedIn",
    href: (url) => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
    icon: { viewBox: "0 0 448 512", path: "M100.3 448l-92.9 0 0-299.1 92.9 0 0 299.1zM53.8 108.1C24.1 108.1 0 83.5 0 53.8 0 39.5 5.7 25.9 15.8 15.8s23.8-15.8 38-15.8 27.9 5.7 38 15.8 15.8 23.8 15.8 38c0 29.7-24.1 54.3-53.8 54.3zM447.9 448l-92.7 0 0-145.6c0-34.7-.7-79.2-48.3-79.2-48.3 0-55.7 37.7-55.7 76.7l0 148.1-92.8 0 0-299.1 89.1 0 0 40.8 1.3 0c12.4-23.5 42.7-48.3 87.9-48.3 94 0 111.3 61.9 111.3 142.3l0 164.3-.1 0z" },
  },
  {
    label: "WhatsApp",
    href: (url) => `https://wa.me/?text=${encodeURIComponent(`${SHARE_TEXT} ${url}`)}`,
    icon: { viewBox: "0 0 448 512", path: "M380.9 97.1c-41.9-42-97.7-65.1-157-65.1-122.4 0-222 99.6-222 222 0 39.1 10.2 77.3 29.6 111L0 480 117.7 449.1c32.4 17.7 68.9 27 106.1 27l.1 0c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157zm-157 341.6c-33.2 0-65.7-8.9-94-25.7l-6.7-4-69.8 18.3 18.6-68.1-4.4-7c-18.5-29.4-28.2-63.3-28.2-98.2 0-101.7 82.8-184.5 184.6-184.5 49.3 0 95.6 19.2 130.4 54.1s56.2 81.2 56.1 130.5c0 101.8-84.9 184.6-186.6 184.6zM325.1 300.5c-5.5-2.8-32.8-16.2-37.9-18-5.1-1.9-8.8-2.8-12.5 2.8s-14.3 18-17.6 21.8c-3.2 3.7-6.5 4.2-12 1.4-32.6-16.3-54-29.1-75.5-66-5.7-9.8 5.7-9.1 16.3-30.3 1.8-3.7 .9-6.9-.5-9.7s-12.5-30.1-17.1-41.2c-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2s-9.7 1.4-14.8 6.9c-5.1 5.6-19.4 19-19.4 46.3s19.9 53.7 22.6 57.4c2.8 3.7 39.1 59.7 94.8 83.8 35.2 15.2 49 16.5 66.6 13.9 10.7-1.6 32.8-13.4 37.4-26.4s4.6-24.1 3.2-26.4c-1.3-2.5-5-3.9-10.5-6.6z" },
  },
];

/**
 * Phones and tablets open their share sheet: Messenger, Viber, Instagram,
 * SMS… On a computer the link is copied (the desktop share menus, like
 * macOS's, offer little more than copying).
 */
const shareApp = async () => {
  const url = shareUrl();
  const isTouchDevice = window.matchMedia?.("(pointer: coarse)").matches;
  if (navigator.share && isTouchDevice) {
    try {
      await navigator.share({ title: "Money Map", text: SHARE_TEXT, url });
    } catch {
      // Closed without sharing: nothing to do.
    }
    return;
  }
  try {
    await navigator.clipboard.writeText(url);
    Swal.fire({
      icon: "success",
      title: "Link copied",
      text: "Paste it anywhere to share Money Map.",
      timer: 1800,
      showConfirmButton: false,
    });
  } catch {
    Swal.fire({ icon: "info", title: "Share Money Map", text: url, confirmButtonText: "OK" });
  }
};

const Footer = () => {
  const { theme } = useContext(ThemeContext);
  const year = new Date().getFullYear();

  const [zennOpen, setZennOpen] = useState(false);
  // Once opened, Zenn stays mounted so its conversation is kept when closed.
  const [zennUsed, setZennUsed] = useState(false);

  return (
    <footer
      className={`app-footer ${theme === "light" ? "app-footer--light" : "app-footer--dark"}`}
    >
      <div className="container app-footer__inner">
        <div className="app-footer__top">
          <div className="app-footer__brand">
            <Link to="/" className="app-footer__brand-link">
              <span className="app-footer__brand-icon" aria-hidden>
                <i className="fa-solid fa-coins"></i>
              </span>
              <span className="app-footer__brand-text">
                <span className="app-footer__brand-name">Money Map</span>
                <span className="app-footer__brand-tagline">
                  Expenses, income & work hours in one place
                </span>
              </span>
            </Link>
          </div>

          <nav className="app-footer__social" aria-label="Share Money Map">
            <span className="app-footer__share-label">Share</span>
            {SHARE_TARGETS.map(({ label, href, icon }) => (
              <a
                key={label}
                href={href(shareUrl())}
                className="app-footer__social-link"
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Share on ${label}`}
                title={`Share on ${label}`}
              >
                <svg
                  viewBox={icon.viewBox}
                  className="app-footer__social-icon"
                  aria-hidden="true"
                  focusable="false"
                >
                  <path fill="currentColor" d={icon.path} />
                </svg>
              </a>
            ))}
            <button
              type="button"
              className="app-footer__social-link"
              onClick={shareApp}
              aria-label="Share Money Map"
              title="Share or copy the link"
            >
              <i className="fa-solid fa-share-nodes" aria-hidden></i>
            </button>
          </nav>
        </div>

        <div className="app-footer__bottom">
          <div className="app-footer__legal">
            <p className="app-footer__copy mb-0">
              © {year} Money Map. All rights reserved.
            </p>
            <p className="app-footer__rights mb-0">
              Intellectual property rights belong to Money Map. Unauthorized
              copying or redistribution is prohibited.
            </p>
            <p className="app-footer__credit mb-0">
              Created by{" "}
              <a
                href="https://sakisdevlab.vercel.app/"
                className="app-footer__credit-name"
                target="_blank"
                rel="noopener noreferrer"
                title="Visit SakisDev Lab portfolio"
              >
                SakisDev Lab
              </a>
            </p>
          </div>

          <div className="app-footer__actions">
            <Link
              to="/contact"
              className="app-footer__chat"
              aria-label="Open chat and contact"
              title="Chat"
            >
              <i className="fa-solid fa-comments" aria-hidden></i>
            </Link>

            <button
              type="button"
              className={`app-footer__chatbot${zennOpen ? " is-active" : ""}`}
              onClick={() => {
                setZennUsed(true);
                setZennOpen((prev) => !prev);
              }}
              aria-label="Open Zenn, the Money Map assistant"
              aria-expanded={zennOpen}
              title="Ask Zenn"
            >
              <img src="/images/zenn.png" alt="" className="app-footer__chatbot-face" />
              <span className="app-footer__chatbot-label">Zenn</span>
            </button>
          </div>
        </div>
      </div>
      {zennUsed && (
        <Suspense fallback={null}>
          <ZennChat open={zennOpen} onClose={() => setZennOpen(false)} />
        </Suspense>
      )}
    </footer>
  );
};

export default Footer;
