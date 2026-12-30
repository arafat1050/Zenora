import { useEffect, useState } from 'react';

export function useAntiScreenshot() {
  const [warningMessage, setWarningMessage] = useState<string | null>(null);

  const triggerWarning = (msg: string) => {
    setWarningMessage(msg);
    setTimeout(() => {
      setWarningMessage(null);
    }, 3200);
  };

  useEffect(() => {
    // 1. Disable Right Click (Context Menu)
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      triggerWarning('⚠️ ZENORA সিকিউরিটি: ছবি ডাউনলোড ও রাইট-ক্লিক সম্পূর্ণ নিষ্ক্রিয় করা হয়েছে।');
      return false;
    };

    // 2. Disable Dragging of any media/images
    const handleDragStart = (e: DragEvent) => {
      e.preventDefault();
      return false;
    };

    // 3. Intercept PrintScreen and common screenshot / devtools shortcuts
    const handleKeyDown = (e: KeyboardEvent) => {
      // PrintScreen key (Windows / Linux)
      if (e.key === 'PrintScreen' || e.code === 'PrintScreen') {
        e.preventDefault();
        // Clear clipboard immediately to block screenshot buffer
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText('');
        }
        triggerWarning('🚫 স্ক্রিনশট ব্লক করা হয়েছে: কপিরাইট আইনের আওতায় এই ওয়েবসাইটের স্ক্রিনশট নেওয়া নিষিদ্ধ।');
      }

      // Ctrl+S or Cmd+S (Save webpage / Save images)
      if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) {
        e.preventDefault();
        triggerWarning('⚠️ ওয়েবপেজ বা ছবি ব্রাউজারে সেভ করা অনুমোদিত নয়।');
      }

      // Ctrl+U or Cmd+U (View Page Source)
      if ((e.ctrlKey || e.metaKey) && (e.key === 'u' || e.key === 'U')) {
        e.preventDefault();
      }

      // Ctrl+Shift+I / Ctrl+Shift+C / Ctrl+Shift+J / F12 (DevTools Inspect)
      if (
        e.key === 'F12' ||
        ((e.ctrlKey || e.metaKey) &&
          e.shiftKey &&
          (e.key === 'I' || e.key === 'i' || e.key === 'C' || e.key === 'c' || e.key === 'J' || e.key === 'j'))
      ) {
        e.preventDefault();
        triggerWarning('🛡️ ডেভেলপার টুলস ও ইন্সপেক্ট অপশন নিষ্ক্রিয় করা হয়েছে।');
      }

      // Mac screenshot shortcuts: Cmd + Shift + 3, Cmd + Shift + 4, Cmd + Shift + 5
      if (e.metaKey && e.shiftKey && ['3', '4', '5'].includes(e.key)) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText('');
        }
        triggerWarning('🚫 স্ক্রিনশট ব্লক করা হয়েছে।');
      }
    };

    // 4. Clear clipboard if window loses focus or user presses printscreen
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'PrintScreen' || e.code === 'PrintScreen') {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText('');
        }
      }
    };

    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('dragstart', handleDragStart);
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('dragstart', handleDragStart);
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  return { warningMessage, triggerWarning };
}
