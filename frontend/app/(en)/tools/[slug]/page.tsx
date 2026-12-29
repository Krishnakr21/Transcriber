import { toolMetadata, ToolPage, toolSlugs } from '../../../../components/pages';

interface Props {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;
export const generateStaticParams = () => toolSlugs('en');
export const generateMetadata = async ({ params }: Props) => toolMetadata('en', (await params).slug);

export default async function Page({ params }: Props) {
  return <ToolPage locale="en" slug={(await params).slug} />;
}
