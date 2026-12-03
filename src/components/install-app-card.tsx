import Link from "next/link";
import { Smartphone } from "lucide-react";

export function InstallAppCard() {
  return (
    <Link href="/install" className="mobile-install-wrap" aria-label="Install dayflow on your phone">
      <span className="mobile-install-card"><span className="mobile-install-icon"><Smartphone size={19} /></span><span><strong>Dayflow, right on your phone</strong><small>Add it to your home screen for a focused day.</small></span><span className="mobile-install-action">Install</span></span>
    </Link>
  );
}
