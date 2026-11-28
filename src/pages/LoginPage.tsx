import React, { useState } from 'react';
import { Eye, EyeOff, Lock, User, AlertCircle, ArrowRight } from 'lucide-react';
import { Button, Input } from '@/components/ui';

interface LoginPageProps {
  onLoginSuccess: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (username.trim().toLowerCase() === 'test' && password === '12345') {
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
        <div className="text-center space-y-1.5 pt-1">
          <div className="flex items-center justify-center gap-2 mb-2">
            <img src="/logo.png" alt="Fastflow" className="h-9 w-auto object-contain" />
          </div>
          <h1 className="text-[22px] font-extrabold text-[#28243A] tracking-tight">
            เข้าสู่ระบบ <span className="text-[#402D7F]">Fastflow</span>
          </h1>
          <p className="text-[12.5px] text-[#77738A]">
            แพลตฟอร์มบริหารจัดการงานดิจิทัลเอเจนซี่
          </p>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-[12.5px] font-semibold text-[#28243A]">
              ชื่อผู้ใช้ (Username)
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-[#A5A1B2] absolute left-3.5 top-2.5" />
              <Input
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (error) setError('');
                }}
                autoFocus
                autoComplete="username"
                placeholder="กรอกชื่อผู้ใช้..."
                className="pl-10 h-10 bg-white"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[12.5px] font-semibold text-[#28243A]">
              รหัสผ่าน (Password)
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#A5A1B2] absolute left-3.5 top-2.5" />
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
                className="absolute right-3 top-2.5 text-[#A5A1B2] hover:text-[#402D7F] cursor-pointer"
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

          <Button type="submit" className="w-full h-11 text-[14px] font-semibold justify-center">
            <span>เข้าสู่ระบบ</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        </form>
      </div>
    </div>
  );
};
