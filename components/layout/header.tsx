import { TbMail, TbPlus } from "react-icons/tb";
import Link from "next/link";

export default function Header() {
  return (
    <div className="flex justify-between items-center px-4 py-2">
      <div className="flex items-center gap-2">
        <TbMail className="w-6 h-6 min-w-6 min-h-6" />
        <h1 className="text-2xl font-bold">Newsletter Composer</h1>
      </div>

      <Link href="/edit" className="flex items-center gap-2 border border-gray-300 rounded px-2 py-1">
        <TbPlus className="w-4 h-4 min-w-4 min-h-4" />
        New Newsletter
      </Link>
    </div>
  );
}