// TEMPORARY stand-in for Hải's client base (decision P7), by Trung. Replace with Hải's file.
import { useEffect } from 'react';

export default function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · ClubFlow` : 'ClubFlow';
  }, [title]);
}
