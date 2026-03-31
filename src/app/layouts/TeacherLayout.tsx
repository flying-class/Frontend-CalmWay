import { Outlet } from 'react-router-dom';
import { TeacherSidebar } from '@widgets/teacher-sidebar';
import { TeacherHeader } from '@widgets/teacher-header';
import './TeacherLayout.css';

export function TeacherLayout() {
  return (
    <div className="teacher-layout">
      {/* Cột trái: Menu điều hướng */}
      <aside className="teacher-sidebar-container">
        <TeacherSidebar />
      </aside>

      {/* Cột phải: Vùng tương tác chính */}
      <main className="teacher-main">
        {/* Header toàn rập */}
        <header className="teacher-header">
          <TeacherHeader />
        </header>

        {/* Nội dung động từng trang */}
        <section className="teacher-content">
          <Outlet />
        </section>
      </main>
    </div>
  );
}
