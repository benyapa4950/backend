
import { NextResponse } from "next/server";
import db from "../../lib/db";
import bcrypt from "bcryptjs";

// ==========================================
// GET: ดึงข้อมูลผู้ใช้ทั้งหมด
// ==========================================
export async function GET() {
  try {
    const [rows] = await db.query(`
      SELECT
        id,
        firstname,
        fullname,
        lastname,
        password,
        username,
        status,
        created_at,
        updated_at

      FROM tbl_users
    `);

    console.log("ดึงข้อมูลผู้ใช้สำเร็จ");

    return NextResponse.json({
      success: true,
      message: "ดึงข้อมูลผู้ใช้สำเร็จ",
      total: rows.length,
      data: rows,
    }, { status: 200 });

  } catch (error) {
    console.error("GET Error:", error);

    return NextResponse.json({
      success: false,
      message: "เกิดข้อผิดพลาดในการดึงข้อมูล",
      error: error.message,
    }, { status: 500 });
  }
}

// ==========================================
// POST: เพิ่มข้อมูลผู้ใช้
// ==========================================
// Handler สำหรับเพิ่มข้อมูลผู้ใช้ใหม่ (POST)

export async function POST(req) {
  try {
    // รับข้อมูล JSON จาก Request
    const body = await req.json();

    // ดึงข้อมูลจาก body
    const {
      firstname,
      fullname,
      lastname,
      username,
      password,
      status = "active",
    } = body;

    // ตรวจสอบข้อมูลที่จำเป็น
    if (
      !firstname ||
      !fullname ||
      !lastname ||
      !username ||
      !password
    ) {
      return NextResponse.json(
        {
          error: "กรุณากรอกข้อมูลให้ครบถ้วน",
        },
        { status: 400 }
      );
    }

    // ตรวจสอบประเภทข้อมูล
    if (
      typeof firstname !== "string" ||
      typeof fullname !== "string" ||
      typeof lastname !== "string" ||
      typeof username !== "string" ||
      typeof password !== "string" ||
      typeof status !== "string"
    ) {
      return NextResponse.json(
        { error: "รูปแบบข้อมูลไม่ถูกต้อง" },
        { status: 400 }
      );
    }

    // ตัดช่องว่างหน้าและหลัง
    const first = firstname.trim();
    const full = fullname.trim();
    const last = lastname.trim();
    const user = username.trim();
    const stat = status.trim();

    // ตรวจสอบข้อมูลหลังตัดช่องว่าง
    if (!first || !full || !last || !user || !password.trim()) {
      return NextResponse.json(
        { error: "กรุณากรอกข้อมูลให้ครบถ้วน" },
        { status: 400 }
      );
    }

    // ตรวจสอบ username ซ้ำ
    const [existing] = await db.query(
      "SELECT id FROM tbl_users WHERE username = ? LIMIT 1",
      [user]
    );

    if (existing.length > 0) {
      return NextResponse.json(
        { error: "Username นี้ถูกใช้งานแล้ว" },
        { status: 409 }
      );
    }

    // เข้ารหัสรหัสผ่าน
    const hashedPassword = await bcrypt.hash(password, 10);

    // เพิ่มข้อมูลลงฐานข้อมูล
    const [result] = await db.query(
      `INSERT INTO tbl_users
      (firstname, fullname, lastname, username, password, status)
      VALUES (?, ?, ?, ?, ?, ?)`,
      [
        first,
        full,
        last,
        user,
        hashedPassword,
        stat,
      ]
    );

    // ส่งผลลัพธ์กลับ
    return NextResponse.json(
      {
        status: "ok",
        message: "เพิ่มข้อมูลผู้ใช้สำเร็จ",
        id: result.insertId,
        data: {
          id: result.insertId,
          firstname: first,
          fullname: full,
          lastname: last,
          username: user,
          status: stat,
        },
      },
      { status: 201 }
    );

  } catch (err) {
    console.error("Database insert error:", err);

    // ตรวจสอบข้อมูลซ้ำ
    if (err.code === "ER_DUP_ENTRY") {
      return NextResponse.json(
        { error: "ข้อมูลซ้ำในระบบ" },
        { status: 409 }
      );
    }

    // กรณีเกิดข้อผิดพลาด
    return NextResponse.json(
      {
        error: "Database error",
        details: err.message,
      },
      { status: 500 }
    );
  }
}
