export class AddCarImage1795800000000 {
    name = "AddCarImage1795800000000";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "cars" ADD COLUMN "image_url" character varying(500)`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "cars" DROP COLUMN "image_url"`);
    }
}
