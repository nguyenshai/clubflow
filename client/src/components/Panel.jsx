// TEMPORARY stand-in for Hải's client base (decision P7), by Trung. Replace with Hải's file.
export default function Panel({ title, titleId, as: Tag = 'section', className = '', children, ...rest }) {
  return (
    <Tag className={`cf-panel ${className}`} aria-labelledby={title ? titleId : undefined} {...rest}>
      {title && (
        <h2 id={titleId} className="h2 mb-3">
          {title}
        </h2>
      )}
      {children}
    </Tag>
  );
}
