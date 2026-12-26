import { useEffect, useId, useRef, type ReactNode } from 'react';
import { caseStudies, projectUrl, projects, site } from '../data/projects';
import { useDiorama } from '../diorama/useDiorama';
import { Link } from '../router/Link';

export function Overlays() {
  const { selected, closeOverlay, showToast } = useDiorama();
  const handled = useRef<string | null>(null);

  useEffect(() => {
    if (selected === 'email' && handled.current !== 'email') {
      handled.current = 'email';
      void navigator.clipboard.writeText(site.contactEmail).then(
        () => showToast(`Copied ${site.contactEmail}`),
        () => showToast(`Copy failed. The address is ${site.contactEmail}`),
      );
    }
    if (selected === 'github' && handled.current !== 'github') {
      handled.current = 'github';
      window.open(site.githubUrl, '_blank', 'noopener,noreferrer');
    }
    if (selected !== 'email' && selected !== 'github') {
      handled.current = selected;
    }
  }, [selected, showToast]);

  if (selected === 'library') {
    return (
      <Dialog title="Resume" onClose={closeOverlay}>
        {site.resumeReady ? (
          <p className="body-3 text-[#e8e0d4]">The resume file is ready to open.</p>
        ) : (
          <p className="body-3 text-[#e8e0d4]">
            The resume PDF is not posted yet. Email me and I will send it.
          </p>
        )}
        <p className="body-6 mt-4 text-[#d7d0c4]">{site.about}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a className="button-md inline-flex rounded-lg bg-[#1d4a3c] px-3 py-2 text-[#f4efe4]" href={`mailto:${site.contactEmail}`}>
            Email for the resume
          </a>
          <Link className="button-md inline-flex rounded-lg px-3 py-2 text-[#f4efe4] shadow-[inset_0_0_0_1px_#6d675c]" href="/resume">
            Open the library page
          </Link>
        </div>
      </Dialog>
    );
  }

  if (selected === 'txnnova') {
    const study = caseStudies.txnnova;
    const project = projects.find((item) => item.slug === 'txnnova');
    if (!study || !project) return null;
    return (
      <Drawer title={study.title} onClose={closeOverlay}>
        <p className="body-3 text-[#e8e0d4]">{study.subtitle}</p>
        <p className="body-6 mt-3 text-[#d7d0c4]">{study.role}</p>
        <img
          className="mt-4 w-full rounded-lg"
          src={study.image.src}
          alt={study.image.alt}
          width={study.image.width}
          height={study.image.height}
        />
        <p className="body-3 mt-4 text-[#e8e0d4]">{study.solution}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a
            className="button-md inline-flex rounded-lg bg-[#1d4a3c] px-3 py-2 text-[#f4efe4]"
            href={projectUrl(project)}
          >
            Open TxnNova
          </a>
          <Link className="button-md inline-flex rounded-lg px-3 py-2 text-[#f4efe4] shadow-[inset_0_0_0_1px_#6d675c]" href="/projects/txnnova">
            Read the case study
          </Link>
        </div>
      </Drawer>
    );
  }

  if (selected === 'lot') {
    return (
      <Dialog title="Currently building" onClose={closeOverlay}>
        <p className="body-3 text-[#e8e0d4]">{site.statusDetail}</p>
        <p className="body-6 mt-4 text-[#d7d0c4]">
          TxnNova is the live building on this street. The next product stays unnamed until it exists.
        </p>
      </Dialog>
    );
  }

  if (selected === 'future') {
    return (
      <Dialog title="Next lot" onClose={closeOverlay}>
        <p className="body-3 text-[#e8e0d4]">
          This loft stays shuttered until the next product is ready to open. No name is posted yet.
        </p>
      </Dialog>
    );
  }

  return null;
}

function Dialog({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const labelId = useId();
  return (
    <div className="pointer-events-auto absolute inset-0 z-30 grid place-items-center bg-[#000000]/45 p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelId}
        className="w-[min(480px,100%)] rounded-2xl bg-[#181818] p-6 shadow-[0_24px_60px_rgba(0,0,0,0.45)]"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id={labelId} className="heading-5 text-[#f4efe4]">
            {title}
          </h2>
          <button
            type="button"
            className="button-sm rounded-lg px-3 py-2 text-[#f4efe4] shadow-[inset_0_0_0_1px_#6d675c]"
            onClick={onClose}
          >
            Close
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

function Drawer({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const labelId = useId();
  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex justify-end bg-[#000000]/35">
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelId}
        className="h-full w-[min(420px,100%)] overflow-auto bg-[#181818] p-6 shadow-[-16px_0_40px_rgba(0,0,0,0.4)]"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id={labelId} className="heading-5 text-[#f4efe4]">
            {title}
          </h2>
          <button
            type="button"
            className="button-sm rounded-lg px-3 py-2 text-[#f4efe4] shadow-[inset_0_0_0_1px_#6d675c]"
            onClick={onClose}
          >
            Close
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </aside>
    </div>
  );
}
