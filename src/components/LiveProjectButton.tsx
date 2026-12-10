import { ArrowUpRight } from 'lucide-react';
export default function LiveProjectButton({ url }: { url: string }) {
  return <a className="inline-link" href={url} target="_blank" rel="noreferrer">Live demo <ArrowUpRight size={15} aria-hidden="true" /></a>;
}
