import { createContext, use, type HTMLAttributes, type ReactElement, type ReactNode } from 'react';
import {
  Dialog as AriaDialog,
  DialogTrigger as AriaDialogTrigger,
  Heading,
  Modal,
  ModalOverlay,
} from 'react-aria-components';
import styles from './drawer.module.css';

interface DrawerContextValue {
  readonly isControlled: boolean;
  readonly isOpen?: boolean;
  readonly onOpenChange?: (isOpen: boolean) => void;
}

const DrawerContext = createContext<DrawerContextValue>({ isControlled: false });

export interface DrawerRootProps {
  readonly isOpen?: boolean;
  readonly onOpenChange?: (isOpen: boolean) => void;
  readonly children: ReactNode;
}

export interface DrawerTriggerProps {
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
  const isControlled = isOpen !== undefined;
  if (isControlled) {
    return (
      <DrawerContext value={{ isControlled: true, isOpen, onOpenChange }}>
        {children}
      </DrawerContext>
    );
  }
  return (
    <DrawerContext value={{ isControlled: false }}>
      <AriaDialogTrigger onOpenChange={onOpenChange}>{children}</AriaDialogTrigger>
    </DrawerContext>
  );
}

function DrawerTrigger({ children }: DrawerTriggerProps): ReactElement {
  return <>{children}</>;
}

function DrawerContent({ 'aria-label': ariaLabel, children }: DrawerContentProps): ReactElement {
  const { isControlled, isOpen, onOpenChange } = use(DrawerContext);
  return (
    <ModalOverlay
      isDismissable
      {...(isControlled ? { isOpen, onOpenChange } : {})}
      className={styles.overlay}
    >
      <Modal className={styles.drawer}>
        <AriaDialog aria-label={ariaLabel} className={styles.dialog}>
          {children}
        </AriaDialog>
      </Modal>
    </ModalOverlay>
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
  Trigger: DrawerTrigger,
  Content: DrawerContent,
  Header: DrawerHeader,
  Body: DrawerBody,
  Footer: DrawerFooter,
};
