import { useEffect } from 'react';

/** Every screen sets its own title (Fix these list: "each screen's own title"). */
export function usePageTitle(title) {
  useEffect(() => {
    document.title = `${title} · ClubFlow`;
  }, [title]);
}

export default usePageTitle;
