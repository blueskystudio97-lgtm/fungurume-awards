import React, { useEffect } from 'react';

/** Définit le titre de l'onglet et, si demandé, interdit l'indexation (pages privées). */
export const Meta: React.FC<{ title: string; noindex?: boolean; children: React.ReactNode }> = ({
  title,
  noindex,
  children,
}) => {
  useEffect(() => {
    const previous = document.title;
    document.title = title;

    let tag: HTMLMetaElement | null = null;
    if (noindex) {
      tag = document.createElement('meta');
      tag.name = 'robots';
      tag.content = 'noindex, nofollow';
      document.head.appendChild(tag);
    }
    return () => {
      document.title = previous;
      tag?.remove();
    };
  }, [title, noindex]);

  return <>{children}</>;
};
