// นำเข้า NextResponse สำหรับส่ง HTTP Response กลับไปยัง Client
import { NextResponse } from "next/server";

// นำเข้า db สำหรับเชื่อมต่อฐานข้อมูล
import db from "../../../lib/db";
import bcrypt from "bcryptjs";
// ============================================================================
// GET By ID Function
// Path: /src/app/api/users/[id]/route.js
// ใช้สำหรับดึงข้อมูลผู้ใช้ตาม ID
// ============================================================================

export async function GET(request, context) {
  try {
    // รับค่า ID จาก URL
    const { id } = await context.params;

    // แปลง ID เป็นตัวเลข
    const userId = Number(id);

    // ตรวจสอบว่า ID ถูกต้องหรือไม่
    if (!Number.isInteger(userId) || userId <= 0) {
      return NextResponse.json(
        {
          status: "error",
          message: "Invalid user ID",
        },
        { status: 400 }
      );
    }

    // ค้นหาข้อมูลผู้ใช้จากฐานข้อมูล
    const [rows] = await db.query(
      "SELECT * FROM tbl_users WHERE id = ? LIMIT 1",
      [userId]
    );

    // ตรวจสอบว่าพบข้อมูลผู้ใช้หรือไม่
    if (rows.length === 0) {
      return NextResponse.json(
        {
          status: "error",
          message: "User not found",
        },
        { status: 404 }
      );
    }

    // ส่งข้อมูลผู้ใช้กลับไป
    return NextResponse.json(
      {
        status: "ok",
        data: rows[0],
      },
      { status: 200 }
    );

  } catch (err) {
    // แสดงข้อผิดพลาดใน Terminal
    console.error("Database query error:", err);

    return NextResponse.json(
      {
        status: "error",
        message: "Database error",
        details: err.message,
      },
      { status: 500 }
    );
  }
}

// ============================================================================
// PUT By ID Function
// ใช้สำหรับแก้ไขข้อมูลผู้ใช้ตาม ID
// (ส่วนนี้ยังเป็นโค้ดจำลองจากโค้ดเดิมของคุณ)
// ============================================================================

//================================================================================
// PUT By ID Function (/src/app/api/users/[id]/route.js)
//================================================================================
// Handler สำหรับรับคำขอแบบ PUT ผ่าน Dynamic Route เช่น PUT /api/users/5
export async function PUT(req, { params }) {
  try {
    // 1. ดึงค่า id จาก URL parameter (Next.js 15+ ต้อง await params ก่อนเสมอ)
    const { id } = await params;

    // ตรวจสอบว่า id ที่ส่งมาใน URL เป็นตัวเลขที่ถูกต้องหรือไม่
    if (!id || isNaN(Number(id))) {
      return NextResponse.json(
        { error: 'รหัส id ใน URL ไม่ถูกต้อง' },
        { status: 400 }
      );
    }

    // 2. รับข้อมูลที่ต้องการแก้ไขจาก Request body
    const body = await req.json();
    const { firstname, fullname, lastname, username, password, status } = body;

    // ตรวจสอบฟิลด์บังคับ (ไม่รวม password เพราะอาจไม่ได้เปลี่ยนรหัสผ่านทุกครั้ง)
    if (!firstname || !fullname || !lastname || !username || !status) {
      return NextResponse.json(
        {
          error:
            'กรุณากรอกข้อมูลให้ครบถ้วน (firstname, fullname, lastname, username, status)',
        },
        { status: 400 }
      );
    }

    // 3. ตรวจสอบว่ามีผู้ใช้งาน id นี้อยู่ในฐานข้อมูลจริงหรือไม่
    const [targetUser] = await db.query(
      'SELECT id FROM tbl_users WHERE id = ? LIMIT 1',
      [id]
    );

    if (targetUser.length === 0) {
      return NextResponse.json(
        { error: 'ไม่พบข้อมูลผู้ใช้ที่ต้องการแก้ไข' },
        { status: 404 }
      );
    }

    // 4. ตรวจสอบว่า username ใหม่ไปซ้ำกับผู้ใช้อื่น (ที่ไม่ใช่ id ตัวเอง) หรือไม่
    const [duplicateUser] = await db.query(
      'SELECT id FROM tbl_users WHERE username = ? AND id != ? LIMIT 1',
      [username.trim(), id]
    );

    if (duplicateUser.length > 0) {
      return NextResponse.json(
        { error: 'Username นี้ถูกใช้งานโดยผู้ใช้อื่นแล้ว' },
        { status: 409 }
      );
    }

    // 5. เตรียมคำสั่ง SQL สำหรับอัปเดตข้อมูล
    let sql = `
      UPDATE tbl_users
      SET firstname = ?, fullname = ?, lastname = ?, username = ?, status = ?
      WHERE id = ?
    `;
    const values = [
      firstname.trim(),
      fullname.trim(),
      lastname.trim(),
      username.trim(),
      status.trim(),
      id,
    ];

    // หากมีการส่ง password ใหม่มาด้วย ให้แฮชและเพิ่มเข้าไปในคำสั่ง UPDATE
    if (password && password.trim() !== '') {
      const hashedPassword = await bcrypt.hash(password, 10);
      sql = `
        UPDATE tbl_users
        SET firstname = ?, fullname = ?, lastname = ?, username = ?, password = ?, status = ?
        WHERE id = ?
      `;
      values.splice(4, 0, hashedPassword); // แทรก hashedPassword ก่อนค่า id
    }

    // สั่งอัปเดตข้อมูลลงฐานข้อมูล
    await db.query(sql, values);

    // 6. ส่งผลลัพธ์กลับเมื่อแก้ไขสำเร็จ
    return NextResponse.json({
      status: 'ok',
      message: 'แก้ไขข้อมูลผู้ใช้สำเร็จ',
      data: {
        id: Number(id),
        firstname: firstname.trim(),
        fullname: fullname.trim(),
        lastname: lastname.trim(),
        username: username.trim(),
        status: status.trim(),
      },
    });
  } catch (err) {
    console.error('Database update error:', err);

    if (err.code === 'ER_DUP_ENTRY') {
      return NextResponse.json(
        { error: 'ข้อมูลซ้ำในระบบ' },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: 'Database error', details: err.message },
      { status: 500 }
    );
  }
}
//================================================================================
// DELETE By ID Function (/src/app/api/users/[id]/route.js)
//================================================================================

// Handler สำหรับรับคำขอแบบ DELETE เพื่อลบข้อมูลผู้ใช้ตาม id เช่น DELETE /api/users/5
export async function DELETE(req, { params }) {
  try {
    // 1. ดึงค่า id จาก URL parameter (Next.js 15+ ต้อง await params ก่อนเสมอ)
    const { id } = await params;

    // ตรวจสอบว่า id ที่ส่งมาใน URL เป็นตัวเลขที่ถูกต้องหรือไม่
    if (!id || isNaN(Number(id))) {
      return NextResponse.json(
        { error: 'รหัส id ใน URL ไม่ถูกต้อง' },
        { status: 400 } // Bad Request
      );
    }

    // 2. ตรวจสอบว่ามีผู้ใช้งาน id นี้อยู่จริงในฐานข้อมูลหรือไม่
    const [targetUser] = await db.query(
      'SELECT id FROM tbl_users WHERE id = ? LIMIT 1',
      [id]
    );

    if (targetUser.length === 0) {
      return NextResponse.json(
        { error: 'ไม่พบข้อมูลผู้ใช้ที่ต้องการลบ' },
        { status: 404 } // Not Found
      );
    }

    // 3. สั่งลบข้อมูลออกจากตาราง tbl_users โดยใช้ parameterized query (?)
    await db.query('DELETE FROM tbl_users WHERE id = ?', [id]);

    // 4. ส่งผลลัพธ์กลับเมื่อลบข้อมูลสำเร็จ
    return NextResponse.json({
      status: 'ok',
      message: 'ลบข้อมูลผู้ใช้สำเร็จ',
      deletedId: Number(id),
    });
  } catch (err) {
    // บันทึก error ไว้ดูใน server log
    console.error('Database delete error:', err);

    // กรณีเกิดข้อผิดพลาดอื่น ๆ จากฐานข้อมูลหรือระบบ
    return NextResponse.json(
      { error: 'Database error', details: err.message },
      { status: 500 }
    );
  }
}