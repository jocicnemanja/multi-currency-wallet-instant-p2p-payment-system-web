import { createContext, use, type HTMLAttributes, type ReactElement, type ReactNode } from 'react';
import {
  Dialog as AriaDialog,
  DialogTrigger as AriaDialogTrigger,
  Heading,
  Modal,
  ModalOverlay,
} from 'react-aria-components';
import styles from './dialog.module.css';

interface DialogContextValue {
  readonly isControlled: boolean;
  readonly isOpen?: boolean;
  readonly onOpenChange?: (isOpen: boolean) => void;
}

const DialogContext = createContext<DialogContextValue>({ isControlled: false });

export interface DialogRootProps {
  readonly isOpen?: boolean;
  readonly onOpenChange?: (isOpen: boolean) => void;
  readonly children: ReactNode;
}

export interface DialogTriggerProps {
  readonly children: ReactNode;
}

export interface DialogContentProps {
  readonly 'aria-label'?: string;
  readonly children: ReactNode;
}

export interface DialogSectionProps extends HTMLAttributes<HTMLDivElement> {
  readonly children: ReactNode;
}

function DialogRoot({ isOpen, onOpenChange, children }: DialogRootProps): ReactElement {
  const isControlled = isOpen !== undefined;
  if (isControlled) {
    return (
      <DialogContext.Provider value={{ isControlled: true, isOpen, onOpenChange }}>
        {children}
      </DialogContext.Provider>
    );
  }
  return (
    <DialogContext.Provider value={{ isControlled: false }}>
      <AriaDialogTrigger onOpenChange={onOpenChange}>{children}</AriaDialogTrigger>
    </DialogContext.Provider>
  );
}

function DialogTrigger({ children }: DialogTriggerProps): ReactElement {
  return <>{children}</>;
}

function DialogContent({
  'aria-label': ariaLabel,
  children,
}: DialogContentProps): ReactElement {
  const { isControlled, isOpen, onOpenChange } = use(DialogContext);
  return (
    <ModalOverlay
      isDismissable
      {...(isControlled ? { isOpen, onOpenChange } : {})}
      className={styles.overlay}
    >
      <Modal className={styles.modal}>
        <AriaDialog aria-label={ariaLabel} className={styles.dialog}>
          {children}
        </AriaDialog>
      </Modal>
    </ModalOverlay>
  );
}

function DialogHeader({ children, className, ...props }: DialogSectionProps): ReactElement {
  return (
    <div {...props} className={[styles.header, className].filter(Boolean).join(' ')}>
      <Heading slot="title" className={styles.title}>
        {children}
      </Heading>
    </div>
  );
}

function DialogBody({ children, className, ...props }: DialogSectionProps): ReactElement {
  return (
    <div {...props} className={[styles.body, className].filter(Boolean).join(' ')}>
      {children}
    </div>
  );
}

function DialogFooter({ children, className, ...props }: DialogSectionProps): ReactElement {
  return (
    <div {...props} className={[styles.footer, className].filter(Boolean).join(' ')}>
      {children}
    </div>
  );
}

export const Dialog = {
  Root: DialogRoot,
  Trigger: DialogTrigger,
  Content: DialogContent,
  Header: DialogHeader,
  Body: DialogBody,
  Footer: DialogFooter,
};
