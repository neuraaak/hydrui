interface ModalBackdropProps {
  onClick: () => void;
}

// Closes the modal on a click outside of it. The keyboard and screen readers
// have the Escape key and the buttons of the modal instead.
function ModalBackdrop({ onClick }: Readonly<ModalBackdropProps>) {
  return (
    <button
      type="button"
      className="modal-backdrop cursor-default"
      aria-hidden="true"
      tabIndex={-1}
      onClick={() => onClick()}
    />
  );
}

export default ModalBackdrop;
