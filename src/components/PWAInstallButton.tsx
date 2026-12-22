import { useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        aria-label="تثبيت التطبيق على الجهاز"
        className="inline-flex items-center justify-center gap-1.5 min-h-[40px] sm:min-h-[42px] px-2.5 sm:px-3 rounded-lg bg-[#1A1D21] text-white text-sm font-semibold hover:bg-[#2C3138] active:scale-95 transition-[background-color,transform] duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]"
      >
        <Download className="w-4 h-4 shrink-0" />
        <span className="hidden sm:inline">تثبيت</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
          onClick={() => setShowGuide(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="install-guide-title"
            dir="rtl"
            className="w-full max-w-sm rounded-2xl bg-[#FFFFFF] border border-[#D5D9D3] p-5 shadow-2xl text-[#16181B]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <h2 id="install-guide-title" className="text-lg font-bold">
                {isIOS ? 'تثبيت التطبيق على آيفون' : 'تثبيت التطبيق على أندرويد'}
              </h2>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="إغلاق"
                className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] rounded-lg text-[#555B62] hover:bg-[#ECEEEA] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-3 space-y-2 text-sm text-[#353B42] leading-relaxed list-decimal list-inside">
                <li>اضغط على زر <strong>مشاركة (Share)</strong> في متصفح Safari.</li>
                <li>اختر <strong>إضافة إلى الشاشة الرئيسية (Add to Home Screen)</strong>.</li>
                <li>اضغط <strong>إضافة</strong> ليفتح كتطبيق مستقل.</li>
              </ol>
            ) : (
              <ol className="mt-3 space-y-2 text-sm text-[#353B42] leading-relaxed list-decimal list-inside">
                <li>افتح رابط التطبيق في متصفح <strong>Chrome</strong> على هاتف أندرويد.</li>
                <li>اضغط على قائمة <strong>النقاط الثلاث (⋮)</strong> في أعلى المتصفح.</li>
                <li>اختر <strong>تثبيت التطبيق (Install app)</strong> أو <strong>إضافة إلى الشاشة الرئيسية</strong>.</li>
              </ol>
            )}

            <p className="mt-3 text-xs text-[#60666D] leading-relaxed">
              بعد التثبيت يعمل التطبيق بملء الشاشة مع أيقونة مخصصة وبدون إنترنت، مع حفظ عداد النقرات وإعدادات المؤقت تلقائياً.
            </p>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-4 w-full min-h-[44px] rounded-xl bg-[#1A1D21] text-white text-sm font-semibold hover:bg-[#2C3138] active:scale-[0.98] transition-[background-color,transform] duration-150 cursor-pointer"
            >
              حسناً
            </button>
          </div>
        </div>
      )}
    </>
  );
}
