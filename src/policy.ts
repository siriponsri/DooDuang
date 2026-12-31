export const dayKey = (now = Date.now()) =>
	new Date(now + 25200000).toISOString().slice(0, 10);
export const purge = ["requests", "limits", "admin_sessions"].map(
	(t) => "DELETE FROM " + t + " WHERE expires<?",
);
export const sessionSQL =
	"SELECT s.email,s.csrf FROM admin_sessions s JOIN admin_users u ON s.email=u.email WHERE s.id=? AND s.expires>? AND u.enabled=1";
export const ownerStatement =
	"ข้าพเจ้ารับรองว่าเขียนข้อความและสำรับนี้เอง มีสิทธิ์เผยแพร่ และได้ระบุแหล่งที่มาตรงตามจริง";
