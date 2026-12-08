import { forwardRef } from 'react';

// Surface with hairline border. tone: linen (default) or ivory.
const Card = forwardRef(function Card({ tone = 'linen', className = '', children, ...props }, ref) {
  return (
    <div ref={ref} className={`rounded-card border border-hairline ${tone === 'linen' ? 'bg-linen' : 'bg-ivory'} ${className}`} {...props}>
      {children}
    </div>
  );
});

export default Card;
