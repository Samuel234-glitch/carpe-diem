import { NextResponse } from "next/server";
import { getServiceSupabase } from "@/src/lib/supabase";
import { isAdminRequestAuthorized } from "@/src/lib/admin-auth";

export const runtime = "nodejs";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminRequestAuthorized(request))) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    if (!UUID_REGEX.test(id)) {
      return NextResponse.json({ error: "ID de bloqueo inválido." }, { status: 400 });
    }

    const db = getServiceSupabase();
    const { data: deleted, error } = await db
      .from("blocked_slots")
      .delete()
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) {
      console.error("Error eliminando bloqueo:", error);
      return NextResponse.json(
        { error: "No se pudo eliminar el bloqueo." },
        { status: 500 }
      );
    }

    if (!deleted) {
      return NextResponse.json({ error: "Bloqueo no encontrado." }, { status: 404 });
    }

    return NextResponse.json({ deletedId: deleted.id }, { status: 200 });
  } catch (err) {
    console.error("Error inesperado en DELETE /api/admin/blocked-slots/[id]:", err);
    return NextResponse.json({ error: "Error interno." }, { status: 500 });
  }
}