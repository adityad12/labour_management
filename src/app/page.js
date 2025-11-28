'use client'
import { useTranslation } from "react-i18next";
import Link from "next/link";
import GetStartedButton from '@/app/components/GetStartedButton';

export default function LandingPage() {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-white text-black font-sans">

      {/* Hero Cards */}
      <section className="py-12 px-4 md:px-16 text-center">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">

          {/* Card 1 */}
          <div className="bg-blue-100 p-6 rounded-lg shadow hover:shadow-lg transition">
            <div className="text-4xl mb-4">⏱️</div>
            <h3 className="text-xl font-semibold mb-2">
              {t("landing.attendance_title")}
            </h3>
            <p className="text-gray-600 mb-4">
              {t("landing.attendance_desc")}
            </p>
            <Link
              href="/attendance"
              className="bg-blue-700 text-white px-4 py-2 rounded inline-block"
            >
              {t("landing.btn")}
            </Link>
          </div>

          {/* Card 2 */}
          <div className="bg-orange-100 p-6 rounded-lg shadow hover:shadow-lg transition">
            <div className="text-4xl mb-4">💵</div>
            <h3 className="text-xl font-semibold mb-2">
              {t("landing.salary_title")}
            </h3>
            <p className="text-gray-600 mb-4">
              {t("landing.salary_desc")}
            </p>
            <Link
              href="/payouts"
              className="bg-orange-500 text-white px-4 py-2 rounded inline-block"
            >
              {t("landing.btn")}
            </Link>
          </div>

          {/* Card 3 */}
          <div className="bg-yellow-100 p-6 rounded-lg shadow hover:shadow-lg transition">
            <div className="text-4xl mb-4">🤝</div>
            <h3 className="text-xl font-semibold mb-2">
              {t("landing.loan_title")}
            </h3>
            <p className="text-gray-600 mb-4">
              {t("landing.loan_desc")}
            </p>
            <Link
              href="/loans"
              className="bg-yellow-500 text-white px-4 py-2 rounded inline-block"
            >
              {t("landing.btn")}
            </Link>
          </div>
        </div>

        {/* Headline */}
        <h1 className="text-3xl md:text-4xl font-bold mb-4">
          {t("landing.headline")}
        </h1>
        <p className="text-gray-600 max-w-xl mx-auto mb-12">
          {t("landing.subheadline")}
        </p>

        {/* Testimony + Key Features */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">

          <div>
            <h4 className="font-semibold mb-2">{t("landing.testimony_title")}</h4>
            <ul className="text-gray-700">
              <li>👤 {t("landing.testimony_farmers")}</li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-2">{t("landing.features_title")}</h4>
            <ul className="text-gray-700">
              <li>⚙️ {t("landing.feature_attendance")}</li>
              <li>⚙️ {t("landing.feature_loans")}</li>
            </ul>
          </div>
        </div>

        {/* CTA Button */}
        <GetStartedButton textKey="landing.get_started" />
      </section>
    </div>
  );
}
