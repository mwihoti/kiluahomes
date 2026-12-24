import { useRef, useEffect } from "react";
import { ArrowLeft, X } from "lucide-react";
export default function Dialog({
  title,
  back,
  close,
  children,
  wide,
}: {
  title: string;
  back?: () => void;
  close: () => void;
  children: React.ReactNode;
  wide: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={wide ? "wide" : ""}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      aria-label={title}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="dialogInner">
        <div className="dialogTop row">
          {back && (
            <button className="circle" aria-label="Back" onClick={back}>
              <ArrowLeft size={18} />
            </button>
          )}
          <h2>{title}</h2>
          <button className="circle" aria-label="Close" onClick={close}>
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
