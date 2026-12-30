-- ====================================================================
-- NAGAH PRODUCTION POSTGRESQL SNAPSHOT
-- Database: postgres
-- Database Engine: PostgreSQL 17.6 on x86_64-pc-linux-gnu, compiled by gcc (GCC) 15.2.0, 64-bit
-- Snapshot Generated At: 2026-08-28T05:58:28.176Z
-- Server Timestamp: Fri Aug 28 2026 05:58:28 GMT+0000 (Coordinated Universal Time)
-- ====================================================================

SET statement_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;

BEGIN;

--
-- Table structure & data for: public.branches
--
CREATE TABLE IF NOT EXISTS public.branches (
  "id" UUID DEFAULT gen_random_uuid() NOT NULL,
  "legacy_id" VARCHAR(100),
  "name" VARCHAR(255) NOT NULL,
  "created_at" TIMESTAMP WITH TIME ZONE DEFAULT now(),
  "updated_at" TIMESTAMP WITH TIME ZONE DEFAULT now(),
  PRIMARY KEY ("id")
);

--
-- Table structure & data for: public.educational_programs
--
CREATE TABLE IF NOT EXISTS public.educational_programs (
  "id" UUID DEFAULT gen_random_uuid() NOT NULL,
  "legacy_id" VARCHAR(100),
  "title_arabic" VARCHAR(255) NOT NULL,
  "created_at" TIMESTAMP WITH TIME ZONE DEFAULT now(),
  PRIMARY KEY ("id")
);

--
-- Table structure & data for: public.courses
--
CREATE TABLE IF NOT EXISTS public.courses (
  "id" UUID DEFAULT gen_random_uuid() NOT NULL,
  "legacy_id" VARCHAR(100),
  "program_id" UUID,
  "code" VARCHAR(100) NOT NULL,
  "title_arabic" VARCHAR(255) NOT NULL,
  "created_at" TIMESTAMP WITH TIME ZONE DEFAULT now(),
  PRIMARY KEY ("id")
);

--
-- Table structure & data for: public.users
--
CREATE TABLE IF NOT EXISTS public.users (
  "id" UUID DEFAULT gen_random_uuid() NOT NULL,
  "legacy_id" VARCHAR(100),
  "email" VARCHAR(255),
  "full_name_arabic" VARCHAR(255) NOT NULL,
  "role" VARCHAR(50) NOT NULL,
  "branch_id" UUID,
  "created_at" TIMESTAMP WITH TIME ZONE DEFAULT now(),
  PRIMARY KEY ("id")
);

--
-- Table structure & data for: public.students
--
CREATE TABLE IF NOT EXISTS public.students (
  "id" UUID NOT NULL,
  "legacy_id" VARCHAR(100),
  "student_code" VARCHAR(100) NOT NULL,
  "grade_level" VARCHAR(100),
  "academic_points" INTEGER DEFAULT 0,
  "financial_status" VARCHAR(50) DEFAULT 'Regular'::character varying,
  "created_at" TIMESTAMP WITH TIME ZONE DEFAULT now(),
  "updated_at" TIMESTAMP WITH TIME ZONE DEFAULT now(),
  PRIMARY KEY ("id")
);

--
-- Table structure & data for: public.trainers
--
CREATE TABLE IF NOT EXISTS public.trainers (
  "id" UUID NOT NULL,
  "legacy_id" VARCHAR(100),
  "specialty" VARCHAR(255),
  "created_at" TIMESTAMP WITH TIME ZONE DEFAULT now(),
  PRIMARY KEY ("id")
);

--
-- Table structure & data for: public.student_groups
--
CREATE TABLE IF NOT EXISTS public.student_groups (
  "id" UUID DEFAULT gen_random_uuid() NOT NULL,
  "legacy_id" VARCHAR(100),
  "course_id" UUID,
  "trainer_id" UUID,
  "branch_id" UUID,
  "name" VARCHAR(255) NOT NULL,
  "capacity" INTEGER DEFAULT 20,
  "created_at" TIMESTAMP WITH TIME ZONE DEFAULT now(),
  PRIMARY KEY ("id")
);

--
-- Table structure & data for: public.group_enrollments
--
CREATE TABLE IF NOT EXISTS public.group_enrollments (
  "id" UUID DEFAULT gen_random_uuid() NOT NULL,
  "group_id" UUID,
  "student_id" UUID,
  "created_at" TIMESTAMP WITH TIME ZONE DEFAULT now(),
  PRIMARY KEY ("id")
);

--
-- Table structure & data for: public.class_sessions
--
CREATE TABLE IF NOT EXISTS public.class_sessions (
  "id" UUID DEFAULT gen_random_uuid() NOT NULL,
  "legacy_id" VARCHAR(100),
  "group_id" UUID,
  "trainer_id" UUID,
  "session_number" INTEGER NOT NULL,
  "scheduled_start_time" TIMESTAMP WITH TIME ZONE NOT NULL,
  "scheduled_end_time" TIMESTAMP WITH TIME ZONE NOT NULL,
  "status" VARCHAR(50) DEFAULT 'SCHEDULED'::character varying,
  "created_at" TIMESTAMP WITH TIME ZONE DEFAULT now(),
  PRIMARY KEY ("id")
);

--
-- Table structure & data for: public.session_attendance_records
--
CREATE TABLE IF NOT EXISTS public.session_attendance_records (
  "id" UUID DEFAULT gen_random_uuid() NOT NULL,
  "legacy_id" VARCHAR(100),
  "session_id" UUID,
  "student_id" UUID,
  "status" VARCHAR(50) NOT NULL,
  "created_at" TIMESTAMP WITH TIME ZONE DEFAULT now(),
  PRIMARY KEY ("id")
);

--
-- Table structure & data for: public.payment_receipts
--
CREATE TABLE IF NOT EXISTS public.payment_receipts (
  "id" UUID DEFAULT gen_random_uuid() NOT NULL,
  "legacy_id" VARCHAR(100),
  "student_id" UUID,
  "amount" NUMERIC(10, 2) NOT NULL,
  "payment_date" TIMESTAMP WITH TIME ZONE DEFAULT now(),
  "status" VARCHAR(50) DEFAULT 'COMPLETED'::character varying,
  "created_at" TIMESTAMP WITH TIME ZONE DEFAULT now(),
  PRIMARY KEY ("id")
);

--
-- Table structure & data for: public.student_points_transactions
--
CREATE TABLE IF NOT EXISTS public.student_points_transactions (
  "id" UUID DEFAULT gen_random_uuid() NOT NULL,
  "student_id" UUID,
  "points_added" INTEGER NOT NULL,
  "reason" VARCHAR(255) NOT NULL,
  "created_at" TIMESTAMP WITH TIME ZONE DEFAULT now(),
  PRIMARY KEY ("id")
);

--
-- Table structure & data for: public.certificate_templates
--
CREATE TABLE IF NOT EXISTS public.certificate_templates (
  "id" UUID DEFAULT gen_random_uuid() NOT NULL,
  "title" VARCHAR(255) NOT NULL,
  "created_at" TIMESTAMP WITH TIME ZONE DEFAULT now(),
  PRIMARY KEY ("id")
);

--
-- Table structure & data for: public.issued_certificates
--
CREATE TABLE IF NOT EXISTS public.issued_certificates (
  "id" UUID DEFAULT gen_random_uuid() NOT NULL,
  "legacy_id" VARCHAR(100),
  "student_id" UUID,
  "template_id" UUID,
  "issue_date" TIMESTAMP WITH TIME ZONE DEFAULT now(),
  "created_at" TIMESTAMP WITH TIME ZONE DEFAULT now(),
  PRIMARY KEY ("id")
);

--
-- Table structure & data for: public.audit_logs
--
CREATE TABLE IF NOT EXISTS public.audit_logs (
  "id" UUID DEFAULT gen_random_uuid() NOT NULL,
  "actor" VARCHAR(255),
  "action" VARCHAR(255) NOT NULL,
  "target" VARCHAR(255),
  "status" VARCHAR(50) DEFAULT 'SUCCESS'::character varying,
  "created_at" TIMESTAMP WITH TIME ZONE DEFAULT now(),
  PRIMARY KEY ("id")
);

COMMIT;

-- ====================================================================
-- END OF SNAPSHOT (Total Tables: 15, Total Rows: 0)
-- ====================================================================