import { libraryMetadata, LibraryPage } from '../../../components/pages';
import type { Locale } from '../../../lib/i18n/locales';

interface Props {
  params: Promise<{ lang: string }>;
}

export const generateMetadata = async ({ params }: Props) => libraryMetadata((await params).lang as Locale);

export default async function Page({ params }: Props) {
  return <LibraryPage locale={(await params).lang as Locale} />;
}
