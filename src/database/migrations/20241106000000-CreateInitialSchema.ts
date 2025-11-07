import { MigrationInterface, QueryRunner, Table } from 'typeorm';

export class CreateInitialSchema20241106000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Enable UUID extension
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);

    // Create enum types
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE user_role_enum AS ENUM ('user', 'team_a', 'team_b');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE media_type_enum AS ENUM ('video', 'image');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE order_internal_status_enum AS ENUM (
          'PENDING_REVIEW',
          'IN_PROGRESS',
          'COMPLETED_BY_TEAM_B',
          'DELIVERED',
          'REVISION_REQUESTED'
        );
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE order_user_status_enum AS ENUM ('Requested', 'Completed');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    // Create users table
    await queryRunner.createTable(
      new Table({
        name: 'users',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'email',
            type: 'varchar',
            isUnique: true,
          },
          {
            name: 'password',
            type: 'varchar',
          },
          {
            name: 'name',
            type: 'varchar',
          },
          {
            name: 'role',
            type: 'user_role_enum',
            default: "'user'",
          },
          {
            name: 'createdAt',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'updatedAt',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
            onUpdate: 'CURRENT_TIMESTAMP',
          },
        ],
      }),
      true,
    );

    // Create orders table
    await queryRunner.createTable(
      new Table({
        name: 'orders',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'userId',
            type: 'uuid',
          },
          {
            name: 'mediaType',
            type: 'media_type_enum',
          },
          {
            name: 'dimension',
            type: 'varchar',
          },
          {
            name: 'duration',
            type: 'int',
            isNullable: true,
          },
          {
            name: 'internalStatus',
            type: 'order_internal_status_enum',
            default: "'PENDING_REVIEW'",
          },
          {
            name: 'userStatus',
            type: 'order_user_status_enum',
            default: "'Requested'",
          },
          {
            name: 'userRequirements',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'teamANotes',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'teamBNotes',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'finalOutputUrl',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'assignedToTeamB',
            type: 'uuid',
            isNullable: true,
          },
          {
            name: 'reviewedByTeamA',
            type: 'uuid',
            isNullable: true,
          },
          {
            name: 'createdAt',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'updatedAt',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
            onUpdate: 'CURRENT_TIMESTAMP',
          },
        ],
        foreignKeys: [
          {
            columnNames: ['userId'],
            referencedTableName: 'users',
            referencedColumnNames: ['id'],
            onDelete: 'CASCADE',
          },
          {
            columnNames: ['assignedToTeamB'],
            referencedTableName: 'users',
            referencedColumnNames: ['id'],
            onDelete: 'SET NULL',
          },
          {
            columnNames: ['reviewedByTeamA'],
            referencedTableName: 'users',
            referencedColumnNames: ['id'],
            onDelete: 'SET NULL',
          },
        ],
      }),
      true,
    );

    // Create revisions table
    await queryRunner.createTable(
      new Table({
        name: 'revisions',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'orderId',
            type: 'uuid',
          },
          {
            name: 'requestedByUserId',
            type: 'uuid',
          },
          {
            name: 'revisionNotes',
            type: 'text',
          },
          {
            name: 'isResolved',
            type: 'boolean',
            default: false,
          },
          {
            name: 'createdAt',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
        ],
        foreignKeys: [
          {
            columnNames: ['orderId'],
            referencedTableName: 'orders',
            referencedColumnNames: ['id'],
            onDelete: 'CASCADE',
          },
          {
            columnNames: ['requestedByUserId'],
            referencedTableName: 'users',
            referencedColumnNames: ['id'],
            onDelete: 'CASCADE',
          },
        ],
      }),
      true,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('revisions');
    await queryRunner.dropTable('orders');
    await queryRunner.dropTable('users');
    
    // Drop enum types
    await queryRunner.query(`DROP TYPE IF EXISTS order_user_status_enum`);
    await queryRunner.query(`DROP TYPE IF EXISTS order_internal_status_enum`);
    await queryRunner.query(`DROP TYPE IF EXISTS media_type_enum`);
    await queryRunner.query(`DROP TYPE IF EXISTS user_role_enum`);
  }
}

