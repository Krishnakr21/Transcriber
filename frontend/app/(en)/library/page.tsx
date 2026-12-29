import { libraryMetadata, LibraryPage } from '../../../components/pages';

export const metadata = libraryMetadata('en');

export default function Page() {
  return <LibraryPage locale="en" />;
}
