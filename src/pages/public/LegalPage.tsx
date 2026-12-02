import { PublicFooter } from '../../components/PublicFooter';
import { PublicHeader } from '../../components/PublicHeader';
import { useEmpresaConfig } from '../../modules/config/ConfigContext';
import { usePageSeo } from '../../utils/seo';

interface LegalPageProps {
  mode: 'privacidad' | 'terminos';
}

export function LegalPage({ mode }: LegalPageProps) {
  const { config } = useEmpresaConfig();
  const isPrivacy = mode === 'privacidad';

  usePageSeo({
    title: `${isPrivacy ? 'Política de privacidad' : 'Términos y condiciones'} — ${config.nombreComercial}`,
    description: isPrivacy
      ? 'Política de tratamiento de datos personales conforme a la Ley 1581 de 2012 en Colombia.'
      : 'Términos y condiciones comerciales del portal inmobiliario.',
    canonicalPath: isPrivacy ? '/legal/privacidad' : '/legal/terminos',
  });

  return (
    <div className="min-h-screen flex flex-col bg-stone-50">
      <PublicHeader />
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <article className="bg-white border border-stone-200 rounded-xl p-8">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-stone-900 mb-4">
            {isPrivacy
              ? 'Política de Tratamiento de Datos Personales (Ley 1581 de 2012)'
              : 'Términos y Condiciones de Uso'}
          </h1>
          <p className="text-sm sm:text-base text-stone-700 leading-relaxed whitespace-pre-line">
            {isPrivacy ? config.politicaPrivacidad : config.terminosCondiciones}
          </p>
        </article>
      </main>
      <PublicFooter />
    </div>
  );
}
