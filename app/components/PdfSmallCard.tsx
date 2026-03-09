import type { PdfItem } from "@/lib/pdfStore";
import PdfCheckoutButton from "@/app/components/PdfCheckoutButton";
import styles from "@/app/components/PdfSmallCard.module.css";

type PdfSmallCardProps = {
  pdf: PdfItem;
};

export default function PdfSmallCard({ pdf }: PdfSmallCardProps) {
  const priceLabel =
    pdf.price && pdf.price > 0
      ? new Intl.NumberFormat("en-IN", {
          style: "currency",
          currency: "INR",
          maximumFractionDigits: 2,
        }).format(pdf.price)
      : "Free";

  return (
    <div className={styles.card}>
      <div className={styles.cardDetails}>
        <p className={styles.textTitle}>{pdf.title}</p>
        <ol>
          <li>{pdf.description?.trim() ? pdf.description : pdf.originalName}</li>
        </ol>
        <p className={styles.textBody}>{priceLabel}</p>
      </div>

      <PdfCheckoutButton
        pdfId={pdf.id}
        title={pdf.title}
        price={pdf.price}
        paidLabel="Buy Now"
        freeLabel="Download"
        showPriceInPaidLabel={false}
        containerClassName=""
        className={styles.cardButton}
        freeClassName={styles.cardButton}
        errorClassName={styles.errorText}
      />
    </div>
  );
}
