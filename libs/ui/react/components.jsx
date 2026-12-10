// React primitives shared by the React MFEs (Products, Cart, the shell's UI gallery).
// Presentational only: no data fetching, no cart logic, no team knowledge.
// Styled by components.css (ui- prefix) on top of the tokens in tokens.css.
import { money, percentOff } from '../web/format.js';

const cx = (...names) => names.filter(Boolean).join(' ');

export function Button({ variant = 'solid', size, block, className, as: Tag = 'button', ...props }) {
  return (
    <Tag
      type={Tag === 'button' ? 'button' : undefined}
      className={cx('ui-btn', variant === 'outline' && 'ui-btn--outline', size === 'lg' && 'ui-btn--lg', block && 'ui-btn--block', className)}
      {...props}
    />
  );
}

export function Price({ value, was, className }) {
  return (
    <span className={cx('ui-price', className)}>
      {was > value && <span className="ui-price__was">{money(was)}</span>}
      <span className="ui-price__now">{money(value)}</span>
    </span>
  );
}

export function Badge({ tone = 'sale', className, children }) {
  return <span className={cx('ui-badge', `ui-badge--${tone}`, className)}>{children}</span>;
}

export function DiscountBadge({ value, was }) {
  const off = percentOff(value, was);
  return off ? <Badge tone="sale">-{off}%</Badge> : null;
}

/** A layout primitive: image, title and whatever the team puts below. Not a "product card" with business logic. */
export function Card({ image, title, children, className }) {
  return (
    <div className={cx('ui-card', className)}>
      {image && <img className="ui-card__image" src={image} alt="" />}
      {title && <h3 className="ui-card__title">{title}</h3>}
      {children}
    </div>
  );
}
