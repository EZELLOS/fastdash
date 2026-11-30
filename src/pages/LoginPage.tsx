import React, { useState } from 'react';
import { Eye, EyeOff, Lock, Mail, AlertCircle, ArrowRight, ShieldCheck } from 'lucide-react';
import { Button, Input } from '@/components/ui';
import { FastflowLogo } from '@/components/FastflowLogo';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

interface LoginPageProps {
  onLoginSuccess: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError('กรุณากรอกอีเมลและรหัสผ่านให้ครบถ้วน');
      return;
    }

    if (isSupabaseConfigured && supabase) {
      setLoading(true);
      setError('');
      try {
        const { error: authErr } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (authErr) {
          setError(
            authErr.message.toLowerCase().includes('invalid login')
              ? 'อีเมลหรือรหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง'
              : `เข้าสู่ระบบไม่สำเร็จ: ${authErr.message}`
          );
          return;
        }
        onLoginSuccess();
      } catch {
        setError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง');
      } finally {
        setLoading(false);
      }
      return;
    }

    // Offline / local dev fallback when Supabase is not configured
    if (cleanEmail.toLowerCase() === 'test' && password === '12345') {
      setError('');
      onLoginSuccess();
    } else {
      setError('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง');
    }
  };

  return (
    <div className="min-h-screen bg-ambient-mesh flex items-center justify-center p-4">
      <div className="w-full max-w-[420px] liquid-glass-card rounded-[24px] p-6 sm:p-8 space-y-6 shadow-soft-md">
        {/* Brand Title */}
        <div className="text-center space-y-2 pt-1">
          <div className="flex items-center justify-center mb-1">
            <FastflowLogo size="lg" />
          </div>
          <p className="text-[12.5px] text-[#5E5A72]">
            แพลตฟอร์มบริหารจัดการงานดิจิทัลเอเจนซี่
          </p>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#39B982]/10 border border-[#39B982]/25 text-[#238E60] text-[11px] font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>ล็อกอินค้างไว้อัตโนมัติ · ปลอดภัยด้วย Supabase Auth</span>
          </div>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-[12.5px] font-semibold text-[#28243A]">
              {isSupabaseConfigured ? 'อีเมลพนักงาน (Email)' : 'ชื่อผู้ใช้ (Username)'}
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#706C84] absolute left-3.5 top-2.5" />
              <Input
                type={isSupabaseConfigured ? 'email' : 'text'}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError('');
                }}
                autoFocus
                autoComplete="email"
                placeholder={isSupabaseConfigured ? 'name@fastclick.co.th' : 'กรอกชื่อผู้ใช้...'}
                className="pl-10 h-10 bg-white"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[12.5px] font-semibold text-[#28243A]">
              รหัสผ่าน (Password)
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#706C84] absolute left-3.5 top-2.5" />
              <Input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError('');
                }}
                autoComplete="current-password"
                placeholder="กรอกรหัสผ่าน..."
                className="pl-10 pr-10 h-10 bg-white"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-2.5 text-[#706C84] hover:text-[#402D7F] cursor-pointer"
                title={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 px-3 py-2.5 rounded-[10px] bg-[#FEF2F4] border border-[#F6CBD3] text-[#D44F64] text-[12px] font-medium">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <Button
            type="submit"
            disabled={loading}
            className="w-full h-11 text-[14px] font-semibold justify-center"
          >
            <span>{loading ? 'กำลังตรวจสอบสิทธิ์...' : 'เข้าสู่ระบบ'}</span>
            {!loading && <ArrowRight className="w-4 h-4" />}
          </Button>
        </form>
      </div>
    </div>
  );
};
