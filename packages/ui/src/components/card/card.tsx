import type { HTMLAttributes, ReactElement, ReactNode } from 'react';
import styles from './card.module.css';

export interface CardRootProps extends HTMLAttributes<HTMLDivElement> {
  readonly children: ReactNode;
}

export interface CardSectionProps extends HTMLAttributes<HTMLDivElement> {
  readonly children: ReactNode;
}

function CardRoot({ children, className, ...props }: CardRootProps): ReactElement {
  return (
    <div {...props} className={[styles.root, className].filter(Boolean).join(' ')}>
      {children}
    </div>
  );
}

function CardHeader({ children, className, ...props }: CardSectionProps): ReactElement {
  return (
    <div {...props} className={[styles.header, className].filter(Boolean).join(' ')}>
      {children}
    </div>
  );
}

function CardBody({ children, className, ...props }: CardSectionProps): ReactElement {
  return (
    <div {...props} className={[styles.body, className].filter(Boolean).join(' ')}>
      {children}
    </div>
  );
}

function CardFooter({ children, className, ...props }: CardSectionProps): ReactElement {
  return (
    <div {...props} className={[styles.footer, className].filter(Boolean).join(' ')}>
      {children}
    </div>
  );
}

export const Card = {
  Root: CardRoot,
  Header: CardHeader,
  Body: CardBody,
  Footer: CardFooter,
};
