import { Dialog as AriaDialog, Heading, Modal, ModalOverlay } from 'react-aria-components';
import type { HTMLAttributes, ReactElement, ReactNode } from 'react';
import styles from './drawer.module.css';

export interface DrawerRootProps {
  readonly isOpen: boolean;
  readonly onOpenChange: (isOpen: boolean) => void;
  readonly children: ReactNode;
}

export interface DrawerContentProps {
  readonly 'aria-label'?: string;
  readonly children: ReactNode;
}

export interface DrawerSectionProps extends HTMLAttributes<HTMLDivElement> {
  readonly children: ReactNode;
}

function DrawerRoot({ isOpen, onOpenChange, children }: DrawerRootProps): ReactElement {
  return (
    <ModalOverlay isDismissable isOpen={isOpen} onOpenChange={onOpenChange} className={styles.overlay}>
      <Modal className={styles.drawer}>{children}</Modal>
    </ModalOverlay>
  );
}

function DrawerContent({ 'aria-label': ariaLabel, children }: DrawerContentProps): ReactElement {
  return (
    <AriaDialog aria-label={ariaLabel} className={styles.dialog}>
      {children}
    </AriaDialog>
  );
}

function DrawerHeader({ children, className, ...props }: DrawerSectionProps): ReactElement {
  return (
    <div {...props} className={[styles.header, className].filter(Boolean).join(' ')}>
      <Heading slot="title" className={styles.title}>
        {children}
      </Heading>
    </div>
  );
}

function DrawerBody({ children, className, ...props }: DrawerSectionProps): ReactElement {
  return (
    <div {...props} className={[styles.body, className].filter(Boolean).join(' ')}>
      {children}
    </div>
  );
}

function DrawerFooter({ children, className, ...props }: DrawerSectionProps): ReactElement {
  return (
    <div {...props} className={[styles.footer, className].filter(Boolean).join(' ')}>
      {children}
    </div>
  );
}

export const Drawer = {
  Root: DrawerRoot,
  Content: DrawerContent,
  Header: DrawerHeader,
  Body: DrawerBody,
  Footer: DrawerFooter,
};
