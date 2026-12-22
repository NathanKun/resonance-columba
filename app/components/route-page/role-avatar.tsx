import { getRoleHeadStyle } from "@/utils/role-image-utils";
import { Avatar } from "@mui/material";

interface RoleAvatarProps {
  role: string;
}

export default function RoleAvatar({ role }: RoleAvatarProps) {
  const headStyle = getRoleHeadStyle(role);

  return (
    <Avatar className="mx-auto">
      {headStyle ? (
        <span role="img" aria-label={role} className="block w-full h-full" style={headStyle} />
      ) : (
        <span>{role.slice(0, 1)}</span>
      )}
    </Avatar>
  );
}
