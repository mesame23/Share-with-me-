import React, { useState } from 'react';
import {
  ArrowLeft,
  Crown,
  KeyRound,
  Mail,
  Phone,
  Shield,
  User,
} from 'lucide-react';
import { AppConfig, GENERATED_MEDIA } from '../types';
import { OrnateInput } from './OrnateInput';

interface AuthScreenProps {
  config: AppConfig;
  onGoogleSignIn: () => Promise<void>;
  onEmailOrPhoneSignIn: (params: {
    mode: 'phone' | 'email';
    identifier: string;
    password: string;
  }) => Promise<void>;
  onSignUp: (params: {
    displayName: string;
    mode: 'phone' | 'email';
    identifier: string;
    password: string;
  }) => Promise<void>;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  config,
  onGoogleSignIn,
  onEmailOrPhoneSignIn,
  onSignUp,
}) => {
  const [authTab, setAuthTab] = useState<'login' | 'signup'>('login');
  const [identifierMode, setIdentifierMode] = useState<'email' | 'phone'>('email');
  const [displayName, setDisplayName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanId = identifier.trim();
    if (!cleanId) {
      setErrorMsg(identifierMode === 'phone' ? 'يرجى إدخال رقم الهاتف.' : 'يرجى إدخال البريد الإلكتروني.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('يجب أن تتكون كلمة السر من 6 أحرف على الأقل.');
      return;
    }
    if (authTab === 'signup') {
      if (!config.enableRegistration) {
        setErrorMsg('التسجيل الجديد مغلق مؤقتاً من غرفة تحكم المطور.');
        return;
      }
      if (displayName.trim().length < 2) {
        setErrorMsg('يرجى إدخال الاسم الكامل.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('كلمتا السر غير متطابقتين.');
        return;
      }
    }

    setLoading(true);
    try {
      if (authTab === 'login') {
        await onEmailOrPhoneSignIn({
          mode: identifierMode,
          identifier: cleanId,
          password,
        });
      } else {
        await onSignUp({
          displayName: displayName.trim(),
          mode: identifierMode,
          identifier: cleanId,
          password,
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر إتمام العملية.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setErrorMsg('');
    setLoading(true);
    try {
      await onGoogleSignIn();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر تسجيل الدخول بحساب Google.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#080706] text-[#F7F1E3] relative flex items-stretch overflow-hidden"
    >
      {/* Left/Right Luxury Split on Desktop */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden items-end p-14 border-l border-[#D4AF37]/20">
        <img
          src={GENERATED_MEDIA.authBg}
          alt="Share with me luxury lounge"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#080706] via-[#080706]/55 to-[#080706]/35" />

        <div className="relative z-10 max-w-lg space-y-6">
          <div className="flex items-center gap-3 text-[#EDD078]">
            <Crown className="w-6 h-6" />
            <span className="font-display text-lg tracking-wider" dir="ltr">
              {config.appName}
            </span>
          </div>
          <h1 className="text-4xl xl:text-5xl font-bold leading-tight text-balance">
            منصة تواصل بمستوى{' '}
            <span className="gold-text-gradient">الفخامة الملكية</span>
          </h1>
          <p className="text-base text-[#CFC4AD] leading-relaxed">
            {config.tagline}
          </p>
          <div className="pt-4 border-t border-[#D4AF37]/25 grid grid-cols-3 gap-6 text-sm">
            <div>
              <div className="text-lg font-bold text-[#F5D061] tabular-nums">منشورات</div>
              <div className="text-xs text-[#CFC4AD] mt-1">تفاعل ومجتمع راقٍ</div>
            </div>
            <div>
              <div className="text-lg font-bold text-[#F5D061] tabular-nums">فيديوهات</div>
              <div className="text-xs text-[#CFC4AD] mt-1">عرض عمودي سينمائي</div>
            </div>
            <div>
              <div className="text-lg font-bold text-[#F5D061] tabular-nums">نظام XP</div>
              <div className="text-xs text-[#CFC4AD] mt-1">ارتقِ وافتح المزايا</div>
            </div>
          </div>
        </div>
      </div>

      {/* Ornate Auth Form Panel */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-10 relative">
        <div
          className="absolute inset-0 lg:hidden bg-cover bg-center opacity-20"
          style={{ backgroundImage: `url(${GENERATED_MEDIA.authBg})` }}
        />
        <div className="absolute inset-0 lg:hidden bg-gradient-to-b from-[#080706]/80 via-[#080706]/95 to-[#080706]" />

        <div className="relative z-10 w-full max-w-md space-y-7">
          {/* Header Wordmark */}
          <div className="text-center space-y-2">
            <div className="w-12 h-12 mx-auto rounded-full border border-[#D4AF37]/50 bg-[#17140F] flex items-center justify-center text-[#F5D061]">
              <Crown className="w-6 h-6" />
            </div>
            <h2
              className="font-display text-3xl font-bold gold-text-gradient tracking-wider"
              dir="ltr"
            >
              {config.appName}
            </h2>
            <p className="text-sm text-[#CFC4AD]">
              {authTab === 'login'
                ? 'سجّل دخولك للوصول إلى مجتمع النخبة'
                : 'أنشئ حسابك الفاخر وابدأ رحلة رفع مستواك'}
            </p>
          </div>

          {/* Login / Signup Switcher */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-[#14110D] border border-[#D4AF37]/25">
            <button
              type="button"
              onClick={() => {
                setAuthTab('login');
                setErrorMsg('');
              }}
              className={`py-2.5 text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                authTab === 'login'
                  ? 'gold-btn text-[#0A0805]'
                  : 'text-[#CFC4AD] hover:text-[#F5D061]'
              }`}
            >
              تسجيل الدخول
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab('signup');
                setErrorMsg('');
              }}
              className={`py-2.5 text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                authTab === 'signup'
                  ? 'gold-btn text-[#0A0805]'
                  : 'text-[#CFC4AD] hover:text-[#F5D061]'
              }`}
            >
              إنشاء حساب
            </button>
          </div>

          {/* Phone / Email Mode Selector */}
          <div className="flex items-center justify-center gap-6 text-xs">
            <button
              type="button"
              onClick={() => {
                setIdentifierMode('email');
                setIdentifier('');
                setErrorMsg('');
              }}
              className={`pb-1.5 border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                identifierMode === 'email'
                  ? 'border-[#EDD078] text-[#F5D061] font-bold'
                  : 'border-transparent text-[#948973] hover:text-[#CFC4AD]'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              البريد الإلكتروني
            </button>
            <button
              type="button"
              onClick={() => {
                setIdentifierMode('phone');
                setIdentifier('');
                setErrorMsg('');
              }}
              className={`pb-1.5 border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                identifierMode === 'phone'
                  ? 'border-[#EDD078] text-[#F5D061] font-bold'
                  : 'border-transparent text-[#948973] hover:text-[#CFC4AD]'
              }`}
            >
              <Phone className="w-3.5 h-3.5" />
              رقم الهاتف
            </button>
          </div>

          {/* Ornate Slanted Inputs Form */}
          <form onSubmit={handleSubmit} className="space-y-5 px-2">
            {authTab === 'signup' ? (
              <OrnateInput
                label="الاسم الظاهر في المنصة"
                type="text"
                value={displayName}
                onChange={setDisplayName}
                placeholder="مثال: طارق المنصور"
                icon={<User className="w-4 h-4" />}
                required
              />
            ) : null}

            <OrnateInput
              label={
                identifierMode === 'phone'
                  ? 'رقم الهاتف (مع رمز الدولة)'
                  : 'البريد الإلكتروني'
              }
              type={identifierMode === 'phone' ? 'tel' : 'email'}
              value={identifier}
              onChange={setIdentifier}
              placeholder={
                identifierMode === 'phone' ? '+966 50 123 4567' : 'name@example.com'
              }
              icon={
                identifierMode === 'phone' ? (
                  <Phone className="w-4 h-4" />
                ) : (
                  <Mail className="w-4 h-4" />
                )
              }
              dir="ltr"
              required
            />

            <OrnateInput
              label="كلمة السر"
              type="password"
              value={password}
              onChange={setPassword}
              placeholder="••••••••"
              icon={<KeyRound className="w-4 h-4" />}
              dir="ltr"
              required
            />

            {authTab === 'signup' ? (
              <OrnateInput
                label="تأكيد كلمة السر"
                type="password"
                value={confirmPassword}
                onChange={setConfirmPassword}
                placeholder="••••••••"
                icon={<Shield className="w-4 h-4" />}
                dir="ltr"
                required
              />
            ) : null}

            {errorMsg ? (
              <div className="p-3 bg-rose-950/50 border border-rose-500/40 text-rose-200 text-xs leading-relaxed">
                {errorMsg}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={loading}
              className="w-full gold-btn ornate-slant-btn py-3.5 text-sm cursor-pointer disabled:opacity-60"
            >
              <span>
                {loading
                  ? 'جاري المعالجة...'
                  : authTab === 'login'
                    ? 'دخول إلى Share with me'
                    : 'تأسيس الحساب الفاخر'}
                <ArrowLeft className="w-4 h-4" />
              </span>
            </button>
          </form>

          <div className="ornate-divider text-xs text-[#948973]">
            <span>أو المتابعة السريعة</span>
          </div>

          <div className="px-2">
            <button
              type="button"
              onClick={handleGoogle}
              disabled={loading}
              className="w-full ornate-slant-btn py-3 border border-[#D4AF37]/45 bg-[#15120D] hover:bg-[#1E1911] text-[#F5E2A3] text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              <span>
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#F5D061"
                    d="M21.35 11.1H12v2.8h5.35c-.25 1.35-1.55 3.95-5.35 3.95-3.2 0-5.85-2.65-5.85-5.85s2.65-5.85 5.85-5.85c1.85 0 3.05.8 3.75 1.45l2.55-2.45C16.7 3.6 14.55 2.7 12 2.7 6.85 2.7 2.7 6.85 2.7 12s4.15 9.3 9.3 9.3c5.35 0 8.9-3.75 8.9-9.05 0-.6-.05-1.05-.15-1.55z"
                  />
                </svg>
                المتابعة بحساب Google
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
