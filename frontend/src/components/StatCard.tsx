
interface StatCardProps {
  title: string;
  value: string;
  description: string;
  icon: React.ElementType;
}

export default function StatCard({
  title,
  value,
  description,
  icon: Icon
}: StatCardProps) {

  return (
    <div className="bg-white p-5 rounded-2xl border
    border-slate-200 shadow-sm hover:shadow-md transition">

      <div className="flex justify-between items-center">

        <p className="text-sm text-slate-500 font-medium">
          {title}
        </p>

        <div className="bg-teal-50 text-teal-600 p-3 rounded-xl">
          <Icon size={21} />
        </div>

      </div>

      <h3 className="text-3xl font-bold text-slate-800 mt-5">
        {value}
      </h3>

      <p className="text-xs text-slate-500 mt-2">
        {description}
      </p>

    </div>
  );
}
