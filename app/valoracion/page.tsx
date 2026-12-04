import Link from "next/link";
import { ArrowLeft, Compass, Store } from "lucide-react";
import { BusinessValuationModule } from "@/app/components/BusinessValuationModule";

export default function ValoracionPage() {
  return (
    <div className="min-h-screen overflow-x-hidden eco-page font-sans px-4 py-6 sm:px-6 sm:py-8">
      <main className="mx-auto max-w-5xl space-y-6">
        <div className="no-print flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-2xl border border-stone-300 bg-white px-4 py-2.5 text-xs font-extrabold text-stone-800 shadow-sm hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
            >
              <ArrowLeft className="h-4 w-4" />
              Inicio
            </Link>
            <Link
              href="/panel-caserita"
              className="inline-flex items-center gap-1.5 rounded-2xl border border-stone-300 bg-white px-4 py-2.5 text-xs font-extrabold text-stone-800 shadow-sm hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
            >
              <Store className="h-4 w-4 text-amber-600" />
              Mi Puesto
            </Link>
          </div>

          <Link
            href="/demo"
            className="inline-flex items-center gap-1.5 rounded-2xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-emerald-700"
          >
            <Compass className="h-4 w-4" />
            Recorrido Demo
          </Link>
        </div>

        <BusinessValuationModule />
      </main>
    </div>
  );
}
