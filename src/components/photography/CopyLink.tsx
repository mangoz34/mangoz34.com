import CopyAction from "../ui/CopyAction";
import { photoLink } from "./galleryNavigation";

export default function CopyLink({ id }: { id: string }) {
  return (
    <div className="photo-share">
      <CopyAction icon label="Copy link" fieldLabel="Photo link" target={id}
        getText={() => photoLink(window.location.href, id)} />
    </div>
  );
}
