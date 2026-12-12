import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowRight, Flower2 } from 'lucide-react';
import {
  auth, closeAdminSession, readRecoveryCallback, recoveryKey, recoveryLink, verifyAdmin,
} from './auth';

type Mode = 'loading' | 'login' | 'request' | 'change' | 'authorized';
const invalidRecovery = 'Caso o link tenha expirado ou tenha sido aberto em outro navegador, solicite um novo.';
const configError = 'A configuração de autenticação do painel está incompleta.';
const recoverSent = 'Se houver uma conta para este e-mail, você receberá o link de recuperação.';
const checkError = 'Não foi possível confirmar o acesso administrativo. Tente entrar novamente.';

function useAdminAccess() {
  const [mode, setMode] = useState<Mode>('loading');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const timestamp = useRef(0);
  const epoch = useRef(0);
  const modeRef = useRef<Mode>('loading');

  function show(next: Mode) {
    modeRef.current = next;
    setMode(next);
  }

  async function logout() {
    epoch.current++;
    setError('');
    setNotice('');
    setBusy(true);
    show('login');
    try {
      const result = await closeAdminSession();
      if (result?.error) setError('A sessão local foi encerrada. O servidor não confirmou a revogação.');
    } catch {
      setError('A sessão local foi encerrada. O servidor não confirmou a revogação.');
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!auth) {
      setError(configError);
      show('login');
      return;
    }
    const client = auth;
    let active = true;

    async function checkSession() {
      const attempt = ++epoch.current;
      timestamp.current = Date.now();
      try {
        const { data, error: sessionError } = await client.getSession();
        if (sessionError) throw sessionError;
        const authorized = data.session ? await verifyAdmin(data.session) : false;
        if (!active || attempt !== epoch.current) return;
        if (localStorage.getItem(recoveryKey) === 'change') {
          show(data.session ? 'change' : 'login');
          return;
        }
        show(authorized ? 'authorized' : 'login');
        if (data.session && !authorized) {
          await closeAdminSession();
          if (active) setError('Esta conta não está autorizada a acessar o painel.');
        }
      } catch {
        if (active && attempt === epoch.current) {
          show('login');
          setError(checkError);
        }
      }
    }

    async function start() {
      const callback = readRecoveryCallback();
      const pending = localStorage.getItem(recoveryKey);
      if (!callback && pending !== 'processing') {
        if (pending === 'change') {
          const { data } = await client.getSession();
          if (active) show(data.session ? 'change' : 'login');
          return;
        }
        await checkSession();
        return;
      }

      try {
        if (!callback?.expected || !callback.code || pending !== 'requested') throw new Error(invalidRecovery);
        localStorage.setItem(recoveryKey, 'processing');
        const { data, error: exchangeError } = await client.exchangeCodeForSession(callback.code);
        if (exchangeError || !data.session) throw new Error(invalidRecovery);
        localStorage.setItem(recoveryKey, 'change');
        if (active) show('change');
      } catch {
        await closeAdminSession().catch(() => {});
        if (active) { show('login'); setError(invalidRecovery); }
      }
    }

    const { data: { subscription } } = client.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT' && active) {
        epoch.current++;
        show('login');
      }
    });
    const onVisible = () => {
      if (document.visibilityState === 'visible' && modeRef.current === 'authorized' &&
          Date.now() - timestamp.current >= 60_000) void checkSession();
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key !== recoveryKey) return;
      if (event.newValue === 'processing' || event.newValue === 'change') {
        epoch.current++;
        show('login');
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('storage', onStorage);
    void start().catch(() => {
      if (active) { show('login'); setError(checkError); }
    });
    return () => {
      active = false;
      subscription.unsubscribe();
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!auth || busy) return;
    const data = new FormData(event.currentTarget);
    const email = String(data.get('email') ?? '').trim();
    const password = String(data.get('password') ?? '');
    const attempt = ++epoch.current;
    setError('');
    setNotice('');
    setBusy(true);

    try {
      if (mode === 'request') {
        localStorage.setItem(recoveryKey, 'requested');
        const { error: recoveryError } = await auth.resetPasswordForEmail(email, { redirectTo: recoveryLink() });
        if (recoveryError?.status === 429) {
          setError('Aguarde alguns minutos antes de tentar novamente.');
          return;
        }
        setNotice(recoverSent);
        show('login');
        return;
      }
      if (mode === 'change') {
        if (password !== data.get('confirm')) {
          setError('As senhas precisam ser iguais.');
          return;
        }
        if (localStorage.getItem(recoveryKey) !== 'change') throw new Error(invalidRecovery);
        const { error: updateError } = await auth.updateUser({ password });
        if (updateError) {
          setError('Não foi possível alterar a senha. Confira os requisitos ou solicite um novo link.');
          return;
        }
        await logout();
        setNotice('Senha atualizada. Entre com a nova senha.');
        return;
      }
      const { data: login, error: loginError } = await auth.signInWithPassword({ email, password });
      if (loginError || !login.session) {
        setError('Não foi possível entrar. Confira o e-mail e a senha.');
        return;
      }
      timestamp.current = Date.now();
      if (!await verifyAdmin(login.session)) {
        await closeAdminSession();
        setError('Esta conta não está autorizada a acessar o painel.');
        return;
      }
      if (attempt === epoch.current &&
          !['processing', 'change'].includes(localStorage.getItem(recoveryKey) ?? '')) show('authorized');
    } catch {
      if (mode === 'login') await closeAdminSession().catch(() => {});
      setError(mode === 'request' ? recoverSent : checkError);
    } finally {
      setBusy(false);
    }
  }

  function navigate(next: 'login' | 'request') {
    setError('');
    setNotice('');
    show(next);
  }
  return { mode, busy, notice, error, submit, navigate, logout };
}

export function AdminAccess({ children }: { children: (logout: () => void) => ReactNode }) {
  const { mode, busy, notice, error, submit, navigate, logout } = useAdminAccess();
  if (mode === 'authorized') return children(() => { void logout(); });

  return <main className="login"><section className="panel">
    <div className="brand-mark"><Flower2/></div>
    <p className="eyebrow">FLORICULTURA CARVALHO</p>
    <h1>Painel administrativo</h1>
    {mode === 'loading' ? <p role="status">Verificando sessão…</p> : <form key={mode} onSubmit={submit}>
      {mode !== 'change' && <label>E-mail<input name="email" type="email" autoComplete="username" required disabled={busy}/></label>}
      {mode !== 'request' && <label>{mode === 'change' ? 'Nova senha' : 'Senha'}
        <input name="password" type="password" autoComplete={mode === 'change' ? 'new-password' : 'current-password'}
          required minLength={mode === 'change' ? 8 : undefined} disabled={busy}/>
      </label>}
      {mode === 'change' && <label>Confirme a nova senha<input name="confirm" type="password" autoComplete="new-password"
        required minLength={8} disabled={busy}/></label>}
      {notice && <p className="notice" role="status">{notice}</p>}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="button primary" disabled={busy || !auth}>
        {mode === 'change' ? 'Salvar nova senha' : mode === 'request' ? 'Enviar link' : 'Entrar'} <ArrowRight size={16}/>
      </button>
      {mode === 'login' && <button type="button" className="button secondary" disabled={busy || !auth}
        onClick={() => navigate('request')}>Esqueci minha senha</button>}
      {mode === 'request' && <button type="button" className="button secondary" disabled={busy}
        onClick={() => navigate('login')}>Voltar</button>}
      {mode === 'change' && <button type="button" className="button secondary" disabled={busy}
        onClick={() => void logout()}>Cancelar</button>}
    </form>}
  </section></main>;
}
