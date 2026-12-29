import RootShell, { siteMetadata } from '../../components/RootShell';

export { viewport } from '../../components/RootShell';
export const metadata = siteMetadata('en');

export default function Layout({ children }: { children: React.ReactNode }) {
  return <RootShell locale="en">{children}</RootShell>;
}
