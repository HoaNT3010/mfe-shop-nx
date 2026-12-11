import { useEffect, useRef, useState } from 'react';
import { PERMISSIONS, currentSession, getSession, loginUrl, onAuthChange, signInAs, signOut } from '@shop/contracts';

// The header's user icon, owned by the shell (Explore team). Signing in and out go through
// the auth contract; afterwards every MFE hears auth:changed and updates itself.
export default function AccountMenu() {
  const [session, setSession] = useState(currentSession);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const box = useRef(null);

  useEffect(() => {
    const off = onAuthChange(setSession);
    getSession().then(setSession);
    const close = (e) => box.current && !box.current.contains(e.target) && setOpen(false);
    document.addEventListener('click', close);
    return () => {
      off();
      document.removeEventListener('click', close);
    };
  }, []);

  const act = (fn) => async () => {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
      setOpen(false);
    }
  };

  const { user, permissions } = session;
  return (
    <div ref={box} className="position-relative">
      <button
        type="button"
        className="btn p-2 mx-1 d-inline-flex align-items-center gap-1 border-0"
        aria-expanded={open}
        aria-label="Account"
        onClick={() => setOpen(!open)}
      >
        <svg className="d-block" width="24" height="24"><use xlinkHref="#user" /></svg>
        <span className="small fw-semibold" data-testid="account-name">{user ? user.name : 'Sign in'}</span>
      </button>
      {open && (
        <div className="position-absolute end-0 mt-1 p-3 bg-white border rounded-3 shadow" style={{ width: 290, zIndex: 1050 }}>
          {user ? (
            <>
              <div className="fw-semibold">Signed in as {user.name}</div>
              <div className="small text-body-secondary mb-2">You may:</div>
              <ul className="small ps-3 mb-3">
                {permissions.map((p) => (
                  <li key={p}>
                    <code>{p}</code> {PERMISSIONS[p]}
                  </li>
                ))}
              </ul>
              <button type="button" className="ui-btn ui-btn--outline ui-btn--block" disabled={busy} onClick={act(signOut)}>
                Sign out
              </button>
            </>
          ) : (
            <>
              <div className="small text-body-secondary mb-2">Demo users (one sign-in for every MFE):</div>
              <button type="button" className="ui-btn ui-btn--block mb-2" disabled={busy} onClick={act(() => signInAs('customer'))}>
                Sign in as Luke (customer)
              </button>
              <button type="button" className="ui-btn ui-btn--block mb-2" disabled={busy} onClick={act(() => signInAs('staff'))}>
                Sign in as Sam (staff)
              </button>
              <a className="small" href={loginUrl()}>
                Open the sign-in page
              </a>
            </>
          )}
        </div>
      )}
    </div>
  );
}
