import React, { useRef, useState } from 'react';
import { BookOpen, FileText, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BookItem } from '../../types';
import { formatNum } from '../../utils/i18n';
import { getBlobObjectUrl } from '../../utils/idb';

export const BookLibrary: React.FC = () => {
  const { lang, books, fullscreenReaderOpen, setFullscreenReaderOpen } = useApp();

  const [selectedBook, setSelectedBook] = useState<BookItem | null>(null);
  const [pageIndex, setPageIndex] = useState<number>(0);
  const [pdfObjectUrl, setPdfObjectUrl] = useState<string | null>(null);

  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  const visibleBooks = books.filter(
    (b) => b.enabled && (!!b.blobKey || !!b.externalUrl || (b.pages && b.pages.length > 0))
  );

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent, nextFn: () => void, prevFn: () => void) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = e.changedTouches[0].clientY - touchStartY.current;
    touchStartX.current = null;
    touchStartY.current = null;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)) {
      if (dx > 0) nextFn();
      else prevFn();
    }
  };

  // Fullscreen reader when an Admin-uploaded book is opened
  if (fullscreenReaderOpen && selectedBook) {
    const textPages = selectedBook.pages && selectedBook.pages.length > 0 ? selectedBook.pages : null;
    if (textPages) {
      const bPage = Math.min(pageIndex, textPages.length - 1);
      const nextBookPage = () => setPageIndex((p) => Math.min(textPages.length - 1, p + 1));
      const prevBookPage = () => setPageIndex((p) => Math.max(0, p - 1));

      return (
        <div className="fixed inset-0 z-50 h-[100dvh] flex flex-col bg-[#07111a] text-slate-100 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2.5 bg-[#0c1a26] border-b border-white/10 shrink-0">
            <div className="min-w-0">
              <h3 className="text-sm font-bold truncate">{selectedBook.title}</h3>
              <p className="text-[11px] text-amber-400 font-mono-num">
                {lang === 'bn'
                  ? `পৃষ্ঠা ${formatNum(bPage + 1, 'bn')} / ${formatNum(textPages.length, 'bn')}`
                  : `Page ${bPage + 1} / ${textPages.length}`}
              </p>
            </div>
            <button
              onClick={() => setFullscreenReaderOpen(false)}
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-white/10 text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div
            onTouchStart={handleTouchStart}
            onTouchEnd={(e) => handleTouchEnd(e, nextBookPage, prevBookPage)}
            className="flex-1 min-h-0 p-4 flex items-center justify-center overflow-hidden"
          >
            <div className="w-full h-full max-w-2xl rounded-2xl bg-[#0c1a26] border border-amber-500/25 p-5 flex flex-col justify-between overflow-hidden">
              <div className="text-sm leading-relaxed text-slate-200 whitespace-pre-line overflow-y-auto">
                {textPages[bPage]}
              </div>
              <div className="pt-2 border-t border-white/10 flex justify-between text-[10px] text-slate-400">
                <span>{lang === 'bn' ? '← বাম সোয়াইপ: পিছনে' : '← Swipe Left: Prev'}</span>
                <span>{lang === 'bn' ? 'ডান সোয়াইপ: সামনে →' : 'Swipe Right: Next →'}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between px-4 py-2.5 bg-[#0c1a26] border-t border-white/10 pb-safe shrink-0">
            <button
              onClick={prevBookPage}
              disabled={bPage === 0}
              className="min-h-[38px] px-4 rounded-xl bg-white/10 disabled:opacity-35 text-xs font-bold"
            >
              {lang === 'bn' ? 'আগের পৃষ্ঠা' : 'Prev'}
            </button>
            <button
              onClick={nextBookPage}
              disabled={bPage >= textPages.length - 1}
              className="min-h-[38px] px-4 rounded-xl bg-amber-500 text-[#07111a] disabled:opacity-35 text-xs font-bold"
            >
              {lang === 'bn' ? 'পরের পৃষ্ঠা' : 'Next'}
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="fixed inset-0 z-50 h-[100dvh] flex flex-col bg-[#07111a]">
        <div className="flex items-center justify-between px-4 py-3 bg-[#0c1a26] border-b border-white/10 shrink-0">
          <h3 className="text-sm font-bold text-slate-100 truncate">{selectedBook.title}</h3>
          <button
            onClick={() => {
              setFullscreenReaderOpen(false);
              setPdfObjectUrl(null);
            }}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-white/10 text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {pdfObjectUrl ? (
          <iframe src={pdfObjectUrl} title={selectedBook.title} className="flex-1 w-full bg-white" />
        ) : (
          <div className="flex-1 flex items-center justify-center text-sm text-slate-400 p-6">
            {lang === 'bn' ? 'PDF ফাইল পাওয়া যায়নি' : 'PDF file not available'}
          </div>
        )}
      </div>
    );
  }

  // Empty Library state (unless Admin has explicitly uploaded custom files)
  if (visibleBooks.length === 0) {
    return (
      <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-8 text-center space-y-2.5">
        <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center text-amber-400 mx-auto">
          <BookOpen className="w-5 h-5" />
        </div>
        <h2 className="text-sm font-bold text-slate-100">
          {lang === 'bn' ? 'বুক লাইব্রেরি এখন খালি' : 'Book Library is Empty'}
        </h2>
        <p className="text-xs text-slate-400">
          {lang === 'bn'
            ? 'আপাতত এই লাইব্রেরিতে কোনো বই বা কিতাব রাখা হয়নি।'
            : 'No books are currently listed in this library.'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {visibleBooks.map((book) => (
        <div key={book.id} className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-100">{book.title}</h3>
              <p className="text-[11px] text-amber-400 mt-0.5">{book.author}</p>
            </div>
            <FileText className="w-4 h-4 text-slate-400 shrink-0" />
          </div>
          {book.description && <p className="text-xs text-slate-300 leading-relaxed">{book.description}</p>}
          <button
            onClick={async () => {
              setSelectedBook(book);
              setPageIndex(0);
              if (book.blobKey) {
                const url = await getBlobObjectUrl(book.blobKey);
                setPdfObjectUrl(url);
              } else {
                setPdfObjectUrl(book.externalUrl || null);
              }
              setFullscreenReaderOpen(true);
            }}
            className="w-full min-h-[42px] rounded-xl bg-amber-500 hover:bg-amber-400 text-[#07111a] text-xs font-bold flex items-center justify-center gap-2"
          >
            <BookOpen className="w-4 h-4" />
            <span>{lang === 'bn' ? 'খুলুন ও পড়ুন' : 'Open & Read'}</span>
          </button>
        </div>
      ))}
    </div>
  );
};
