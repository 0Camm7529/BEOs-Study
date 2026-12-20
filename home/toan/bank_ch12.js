
    window.BANK_TF_CH1 = [
        // ===== THPT KON TUM 2024–2025 =====
        {
            id: 'kt121_tf1_2', ch: 1, src: 'THPT Kon Tum 2024–2025',
            q: 'Cho hàm số $f(x) = x^3 - 3x$.',
            statements: [
                'Giá trị cực đại của hàm số bằng $4$.',
                'Hàm số $f(x)$ nghịch biến trên khoảng $(-1;1)$.',
                'Có $6$ giá trị nguyên dương của tham số $m$ để giá trị nhỏ nhất của hàm số $g(x)=x^3-3x+m$ trên đoạn $[0;2]$ không lớn hơn $3$.',
                'Có $3$ giá trị nguyên của tham số $n$ để phương trình $x^3-3x+2-n=0$ có ba nghiệm phân biệt.'
            ],
            answers: [false, true, false, true],
            sol: '$f\'(x)=3x^2-3=0\\Rightarrow x=\\pm 1$. a) $f_{\\text{CĐ}}=f(-1)=2\\neq 4$ (S). b) $f\'(x)<0$ trên $(-1;1)$ (Đ). c) $\\min_{[0;2]} f=-2\\Rightarrow m\\le 5$, có $5$ số nguyên dương (S). d) $-2<n-2<2\\Leftrightarrow 0<n<4\\Rightarrow n\\in\\{1;2;3\\}$ (Đ).'
        },
        {
            id: 'kt121_tf1_3', ch: 1, src: 'THPT Kon Tum 2024–2025',
            q: 'Cho hàm số $y = 2x - 1 + \\dfrac{1}{x+1}\\ (1)$.',
            statements: [
                'Tâm đối xứng của đồ thị hàm số là điểm $I(-1;-1)$.',
                'Đồ thị hàm số có $2$ giao điểm với trục $Ox$.',
                'Tiệm cận xiên của đồ thị hàm số $(1)$ có phương trình $y = 2x + 1$.',
                'Biết đường tiệm cận xiên của đồ thị hàm số $(1)$ cắt trục hoành và trục tung thứ tự tại hai điểm $A, B$. Khi đó diện tích tam giác $OAB$ (với $O$ là gốc tọa độ) bằng $\\dfrac{1}{4}$.'
            ],
            answers: [false, true, false, true],
            sol: 'TCĐ $x=-1$, TCX $y=2x-1$. a) $I(-1;-3)$ (S). b) $2x^2+x=0$ có $2$ nghiệm $0; -\\frac{1}{2}$ (Đ). c) TCX là $y=2x-1$ (S). d) $A(\\frac{1}{2};0), B(0;-1)\\Rightarrow S_{OAB}=\\frac{1}{2}\\cdot\\frac{1}{2}\\cdot 1=\\frac{1}{4}$ (Đ).'
        },
        {
            id: 'kt122_tf1_3', ch: 1, src: 'THPT Kon Tum 2024–2025',
            q: 'Cho hàm số $y = 2x + 1 + \\dfrac{1}{x+1}\\ (1)$.',
            statements: [
                'Tiệm cận xiên của đồ thị hàm số $(1)$ có phương trình $y = 2x + 1$.',
                'Biết đường tiệm cận xiên của đồ thị hàm số $(1)$ cắt trục hoành và trục tung thứ tự tại hai điểm $A, B$. Khi đó diện tích tam giác $OAB$ (với $O$ là gốc tọa độ) bằng $\\dfrac{1}{4}$.',
                'Tâm đối xứng của đồ thị hàm số là điểm $I(-1;-1)$.',
                'Đồ thị hàm số có $2$ giao điểm với trục $Ox$.'
            ],
            answers: [true, true, true, false],
            sol: 'a) TCX $y=2x+1$ (Đ). b) $A(-\\frac{1}{2};0), B(0;1)\\Rightarrow S_{OAB}=\\frac{1}{4}$ (Đ). c) Giao TCĐ và TCX là $I(-1;-1)$ (Đ). d) $2x^2+3x+2=0$ vô nghiệm ($\\Delta=-7<0$) (S).'
        },
        {
            id: 'kt122_tf1_4', ch: 1, src: 'THPT Kon Tum 2024–2025',
            q: 'Cho hàm số $f(x) = x^3 - 3x - 2$.',
            statements: [
                'Giá trị cực tiểu của hàm số $f(x)$ bằng $-4$.',
                'Hàm số $f(x)$ đồng biến trên khoảng $(-\\infty;0)$.',
                'Có $3$ giá trị nguyên của tham số $n$ để phương trình $x^3-3x-2-n=0$ có ba nghiệm phân biệt.',
                'Có $7$ giá trị nguyên dương của tham số $m$ để giá trị nhỏ nhất của hàm số $g(x)=x^3-3x-2+m$ trên đoạn $[0;2]$ không lớn hơn $3$.'
            ],
            answers: [true, false, true, true],
            sol: 'a) $f_{\\text{CT}}=f(1)=-4$ (Đ). b) Nghịch biến trên $(-1;1)$ (S). c) $-4<n<0\\Rightarrow n\\in\\{-3;-2;-1\\}$ (Đ). d) $\\min_{[0;2]} f=-4\\Rightarrow -4+m\\le 3\\Rightarrow m\\le 7$, có $7$ số nguyên dương (Đ).'
        },

        // ===== SỞ GD&ĐT CẦN THƠ 2025–2026 (THPT & GDTX) =====
        {
            id: 'ct_tf1_2', ch: 1, src: 'Sở GD&ĐT Cần Thơ 2025–2026',
            q: 'Cho hàm số $y = f(x)$ có đồ thị như hình vẽ bên.',
            diagram: GRAPH_CT_TF2,
            statements: [
                'Bảng biến thiên của hàm số $y = f(x)$ là:' + BBT_CT_TF2,
                'Đồ thị hàm số có đường tiệm cận đứng là $x = -1$.',
                'Hàm số đồng biến trên khoảng $(-2;0)$.',
                'Đồ thị hàm số có tâm đối xứng là $I(-1;1)$.'
            ],
            answers: [true, true, false, false],
            sol: 'a) Đúng theo đồ thị. b) TCĐ $x=-1$ (Đ). c) Gián đoạn tại $x=-1$ nên đồng biến trên $(-2;-1)$ và $(-1;0)$ (S). d) Tâm đối xứng là trung điểm của $(-2;1)$ và $(0;-3)$, tức $I(-1;-1)\\neq I(-1;1)$ (S).'
        },
        {
            id: 'ct_tf1_3', ch: 1, src: 'Sở GD&ĐT Cần Thơ 2025–2026',
            q: 'Một cơ sở đóng giày sản xuất mỗi ngày được $x$ đôi giày với $1\\le x\\le 50$. Tổng chi phí sản xuất $x$ đôi giày (đơn vị nghìn đồng) là $C(x)=x^3-90x^2+2400x+900$. Giả sử cơ sở bán hết sản phẩm mỗi ngày với giá $600$ nghìn đồng/đôi.',
            statements: [
                'Doanh thu của cơ sở khi bán hết $45$ đôi giày là $27$ triệu đồng.',
                'Lợi nhuận thu được trong một ngày lớn nhất khi sản xuất và bán hết $47$ đôi giày.',
                'Tổng chi phí sản xuất $25$ đôi giày là $20$ triệu đồng.',
                'Tổng chi phí cao nhất trong một ngày là $30$ triệu đồng.'
            ],
            answers: [true, true, false, false],
            sol: 'a) $45\\cdot 600 = 27\\,000$ nghìn $= 27$ triệu (Đ). b) $L(x)=-x^3+90x^2-1800x-900$, đạt cực đại tại $30+10\\sqrt{3}\\approx 47{,}32$; $L(47)>L(48)$ (Đ). c) $C(25)=20{,}275$ triệu (S). d) $\\max_{[1;50]} C(x)=20{,}9$ triệu (S).'
        },
        {
            id: 'ctg_tf1_2', ch: 1, src: 'Sở GD&ĐT Cần Thơ (GDTX) 2025–2026',
            q: 'Cho hàm số $y = f(x)$ có đồ thị như hình vẽ bên.',
            diagram: GRAPH_CT_TF2,
            statements: [
                'Bảng biến thiên của hàm số $y = f(x)$ là:' + BBT_CT_TF2,
                'Hàm số nghịch biến trên khoảng $(-2;-1)$.',
                'Đồ thị hàm số có đường tiệm cận đứng là $x = -1$.',
                'Đồ thị hàm số có tâm đối xứng là $I(-1;-1)$.'
            ],
            answers: [true, false, true, true],
            sol: 'a) Đúng theo đồ thị. b) Trên $(-2;-1)$ đồ thị đi lên nên đồng biến (S). c) TCĐ $x=-1$ (Đ). d) Tâm đối xứng $I(-1;-1)$ (Đ).'
        },
        {
            id: 'ctg_tf1_3', ch: 1, src: 'Sở GD&ĐT Cần Thơ (GDTX) 2025–2026',
            q: 'Một chất điểm đi được quãng đường $S(t)$ (đơn vị mét) phụ thuộc thời gian $t$ (giây) theo phương trình $S(t)=-t^3+9t^2+t+10$.',
            statements: [
                'Vận tốc của chuyển động tại thời điểm $t = 2$ giây bằng $15\\text{ m/s}$.',
                'Quãng đường đi được sau khi xuất phát $1$ giây bằng $18\\text{ m}$.',
                'Gia tốc của chuyển động tại thời điểm $t = 2$ giây lớn hơn gia tốc tại thời điểm $t = 4$ giây.',
                'Vận tốc của chuyển động đạt giá trị lớn nhất là $28\\text{ m/s}$.'
            ],
            answers: [false, false, true, true],
            sol: '$v(t)=-3t^2+18t+1$, $a(t)=-6t+18$. a) $v(2)=25\\neq 15$ (S). b) $S(1)=19\\neq 18$ (S). c) $a(2)=6>a(4)=-6$ (Đ). d) $\\max v(t)=v(3)=28\\text{ m/s}$ (Đ).'
        },

        // ===== THPT BÌNH MINH – VĨNH LONG 2025–2026 =====
        {
            id: 'bm_tf1_2', ch: 1, src: 'THPT Bình Minh – Vĩnh Long 2025–2026',
            q: 'Cho hàm số $y = \\dfrac{2x^2 - 10x + 5000}{x}$.',
            statements: [
                'Tiệm cận xiên của đồ thị hàm số là đường thẳng $y = 2x - 10$.',
                'Gọi $x$ là số phần ăn nhà hàng phải chế biến trong ngày ($x>0$), chi phí trung bình (nghìn đồng) là $f(x)=2x-10+\\dfrac{5000}{x}$. Để chi phí trung bình thấp nhất nhà hàng phải chế biến $45$ phần thức ăn.',
                'Hàm số trên không có điểm cực trị.',
                'Giá trị lớn nhất của hàm số là $5000$.'
            ],
            answers: [true, false, false, false],
            sol: '$y=2x-10+\\dfrac{5000}{x}$, $y\'=2-\\dfrac{5000}{x^2}=0\\Leftrightarrow x=\\pm 50$. a) Đúng. b) Nhỏ nhất tại $x=50\\neq 45$ (S). c) Có $2$ điểm cực trị $x=\\pm 50$ (S). d) Không có GTLN (S).'
        }
    ];

    window.BANK_TF_CH2 = [
        // ===== THPT KON TUM 2024–2025 =====
        {
            id: 'kt121_tf2_1', ch: 2, src: 'THPT Kon Tum 2024–2025',
            q: 'Trong không gian $Oxyz$, cho tam giác $ABC$ có $A(-3;4;2),\\; B(-5;6;2),\\; C(-1;2;-4)$ và $M$ là trung điểm đoạn thẳng $BC$.',
            statements: [
                'Tích vô hướng $\\overrightarrow{AB}\\cdot\\overrightarrow{CB} = -16$.',
                'Tọa độ vectơ $\\overrightarrow{CB} = (4;-4;-6)$.',
                'Tọa độ trọng tâm của tam giác $ABC$ bằng $(-3;4;0)$.',
                'Tọa độ vectơ $\\overrightarrow{AM} = (0;0;-3)$.'
            ],
            answers: [false, false, true, true],
            sol: '$\\overrightarrow{AB}=(-2;2;0),\\; \\overrightarrow{CB}=(-4;4;6)$. a) Tích vô hướng $=8+8+0=16$ (S). b) $\\overrightarrow{CB}=(-4;4;6)$ (S). c) $G(-3;4;0)$ (Đ). d) $M(-3;4;-1)\\Rightarrow \\overrightarrow{AM}=(0;0;-3)$ (Đ).'
        },
        {
            id: 'kt122_tf2_2', ch: 2, src: 'THPT Kon Tum 2024–2025',
            q: 'Trong không gian $Oxyz$, cho tam giác $ABC$ có $A(3;4;2),\\; B(-5;6;2),\\; C(-1;2;-4)$ và $M$ là trung điểm đoạn thẳng $BC$.',
            statements: [
                'Tọa độ vectơ $\\overrightarrow{AM} = (-6;0;-3)$.',
                'Tích vô hướng $\\overrightarrow{AB}\\cdot\\overrightarrow{CB} = 40$.',
                'Tọa độ trọng tâm của tam giác $ABC$ bằng $\\left(-\\dfrac{3}{2};6;0\\right)$.',
                'Tọa độ vectơ $\\overrightarrow{CB} = (-4;4;6)$.'
            ],
            answers: [true, true, false, true],
            sol: '$M(-3;4;-1),\\; \\overrightarrow{AB}=(-8;2;0),\\; \\overrightarrow{CB}=(-4;4;6)$. a) $\\overrightarrow{AM}=(-6;0;-3)$ (Đ). b) $32+8+0=40$ (Đ). c) $G(-1;4;0)$ (S). d) $\\overrightarrow{CB}=(-4;4;6)$ (Đ).'
        },

        // ===== SỞ GD&ĐT CẦN THƠ 2025–2026 (THPT & GDTX) =====
        {
            id: 'ct_tf2_4', ch: 2, src: 'Sở GD&ĐT Cần Thơ 2025–2026',
            q: 'Trong không gian $Oxyz$, cho hình chóp $S.ABCD$ đáy chữ nhật có $A\\equiv O$, các điểm $B, D, S$ lần lượt thuộc $Ox, Oy, Oz$ như hình vẽ. Biết $AB=2,\\; AD=4,\\; SA=6$.',
            diagram: SVG_PYRAMID_OXYZ,
            statements: [
                'Tích vô hướng $\\overrightarrow{SB}\\cdot\\overrightarrow{CD}$ bằng $-4$.',
                'Tọa độ điểm $S$ là $(0;0;6)$.',
                'Góc giữa hai vectơ $\\overrightarrow{SC}$ và $\\overrightarrow{BD}$ lớn hơn $70^\\circ$.',
                'Tọa độ trung điểm của đoạn thẳng $BD$ là $(1;2;3)$.'
            ],
            answers: [true, true, false, false],
            sol: '$B(2;0;0), C(2;4;0), D(0;4;0), S(0;0;6)$. a) $\\overrightarrow{SB}\\cdot\\overrightarrow{CD}=(2;0;-6)\\cdot(-2;0;0)=-4$ (Đ). b) $S(0;0;6)$ (Đ). c) $\\cos(\\overrightarrow{SC},\\overrightarrow{BD})=\\frac{3\\sqrt{70}}{70}\\Rightarrow \\approx 68{,}99^\\circ<70^\\circ$ (S). d) Trung điểm $BD$ là $(1;2;0)$ (S).'
        },
        {
            id: 'ctg_tf2_4', ch: 2, src: 'Sở GD&ĐT Cần Thơ (GDTX) 2025–2026',
            q: 'Trong không gian $Oxyz$, cho hình chóp $S.ABCD$ đáy chữ nhật có $A\\equiv O$, các điểm $B, D, S$ lần lượt thuộc $Ox, Oy, Oz$ như hình vẽ. Biết $AB=2,\\; AD=6,\\; SA=7$.',
            diagram: SVG_PYRAMID_OXYZ,
            statements: [
                'Tọa độ trung điểm của đoạn thẳng $BD$ là $(1;3;7)$.',
                'Tích vô hướng $\\overrightarrow{SB}\\cdot\\overrightarrow{CD}$ bằng $-4$.',
                'Tọa độ điểm $S$ là $(0;0;7)$.',
                'Góc giữa hai vectơ $\\overrightarrow{SC}$ và $\\overrightarrow{BD}$ lớn hơn $60^\\circ$.'
            ],
            answers: [false, true, true, false],
            sol: '$B(2;0;0), C(2;6;0), D(0;6;0), S(0;0;7)$. a) Trung điểm $BD$ là $(1;3;0)$ (S). b) $(2;0;-7)\\cdot(-2;0;0)=-4$ (Đ). c) $S(0;0;7)$ (Đ). d) $\\cos(\\overrightarrow{SC},\\overrightarrow{BD})=\\frac{32}{\\sqrt{89}\\sqrt{40}}\\approx 0{,}536\\Rightarrow \\approx 57{,}6^\\circ<60^\\circ$ (S).'
        },

        // ===== THPT BÌNH MINH – VĨNH LONG 2025–2026 =====
        {
            id: 'bm_tf2_3', ch: 2, src: 'THPT Bình Minh – Vĩnh Long 2025–2026',
            q: 'Một nhà kho có nền $ABFE$ hình chữ nhật với mái nghiêng, chiều dài $AE=30\\text{ m}$, chiều rộng $AB=10\\text{ m}$, chiều cao $BC=15\\text{ m}$ và $AD=20\\text{ m}$. Chọn hệ trục $Oxyz$ với $(Oxy)$ là mặt đất: $A(0;0;0),\\; E(30;0;0),\\; B(0;10;0),\\; D(0;0;20)$ và $Q(10;30;0)$ (như hình vẽ).',
            diagram: warehouseSVG(),
            statements: [
                'Gọi $K$ là điểm thỏa $\\overrightarrow{KA}+2\\overrightarrow{KB}+3\\overrightarrow{KC}=\\vec{0}$. Khi đó $\\overrightarrow{KD}\\cdot\\overrightarrow{KH}$ có giá trị âm.',
                'Tại điểm $Q$ dựng một ăng ten cao $32\\text{ m}$ vuông góc mặt đất (đỉnh $S$). Nếu một người leo lên mái nhà thì khoảng cách xa nhất từ người đó đến đỉnh ăng ten $S$ bằng $38\\text{ m}$.',
                'Tọa độ điểm $C(0;10;15)$.',
                'Tọa độ điểm $G(30;10;20)$.'
            ],
            answers: [false, true, true, false],
            sol: '$C(0;10;15),\\; G(30;10;15),\\; H(30;0;20),\\; S(10;30;32)$. a) $K(0;\\frac{25}{3};\\frac{15}{2})\\Rightarrow \\overrightarrow{KD}\\cdot\\overrightarrow{KH}=0+\\frac{625}{9}+\\frac{625}{4}>0$ (S). b) Khoảng cách lớn nhất trên mái là $HS=\\sqrt{20^2+30^2+12^2}=38\\text{ m}$ (Đ). c) $C(0;10;15)$ (Đ). d) $G(30;10;15)$ (S).'
        }
    ];

    window.BANK_SA_CH1 = [
        // ===== THPT KON TUM 2024–2025 =====
        {
            id: 'kt121_sa1_1', ch: 1, src: 'THPT Kon Tum 2024–2025',
            q: 'Một nhà máy sản xuất $x$ sản phẩm mỗi tháng. Chi phí sản xuất là $C(x)=16000+500x-1{,}6x^2+0{,}004x^3$ (nghìn đồng), giá bán mỗi sản phẩm là $p(x)=1700-7x$ (nghìn đồng). Hỏi mỗi tháng nên sản xuất bao nhiêu sản phẩm để lợi nhuận thu được lớn nhất? (Sản phẩm sản xuất ra đều tiêu thụ hết.)',
            answer: 100, displayAnswer: '100',
            sol: '$L(x)=xp(x)-C(x)=-0{,}004x^3-5{,}4x^2+1200x-16000$. $L\'(x)=-0{,}012x^2-10{,}8x+1200=0\\Rightarrow x=100$.'
        },
        {
            id: 'kt121_sa1_3', ch: 1, src: 'THPT Kon Tum 2024–2025',
            q: 'Một nhà xưởng cần sản xuất $31\\,250$ bo mạch chủ. Mỗi máy phay sản xuất $10$ bo mạch/giờ. Chi phí thiết lập mỗi máy là $3$ triệu đồng, chi phí trả cho người giám sát là $600$ nghìn đồng/giờ. Cần sử dụng bao nhiêu máy phay để chi phí hoạt động thấp nhất?',
            answer: 25, displayAnswer: '25',
            sol: '$f(x)=3x+0{,}6\\cdot\\dfrac{3125}{x}=3x+\\dfrac{1875}{x}\\ge 150$, dấu bằng khi $x^2=625\\Rightarrow x=25$.'
        },
        {
            id: 'kt121_sa1_6', ch: 1, src: 'THPT Kon Tum 2024–2025',
            q: 'Cho hàm số $y = f(x)$ có đồ thị như hình vẽ bên dưới. Gọi $M, m$ lần lượt là giá trị lớn nhất và giá trị nhỏ nhất của hàm số $y = f(x)$ trên đoạn $[0;2]$. Giá trị $M - m$ bằng bao nhiêu?',
            diagram: GRAPH_KT_121_C6_SA,
            answer: 4, displayAnswer: '4',
            sol: 'Từ đồ thị trên $[0;2]$: $M = 2$ (tại $x=0$), $m = -2$ (tại $x=2$) $\\Rightarrow M - m = 4$.'
        },
        {
            id: 'kt122_sa1_2', ch: 1, src: 'THPT Kon Tum 2024–2025',
            q: 'Một nhà máy sản xuất $x$ sản phẩm mỗi tháng. Chi phí sản xuất là $C(x)=16000+500x-1{,}6x^2+0{,}004x^3$ (nghìn đồng), giá bán mỗi sản phẩm là $p(x)=1700-7x$ (nghìn đồng). Hỏi mỗi tháng nhà máy thu được lợi nhuận lớn nhất bằng bao nhiêu triệu đồng?',
            answer: 46, displayAnswer: '46',
            sol: 'Lợi nhuận đạt cực đại tại $x=100$: $L(100)=46\\,000$ nghìn đồng $= 46$ triệu đồng.'
        },
        {
            id: 'kt122_sa1_4', ch: 1, src: 'THPT Kon Tum 2024–2025',
            q: 'Một nhà xưởng cần sản xuất $54\\,080$ bo mạch chủ. Mỗi máy phay sản xuất $10$ bo mạch/giờ. Chi phí thiết lập mỗi máy là $4$ triệu đồng, chi phí trả cho người giám sát là $500$ nghìn đồng/giờ. Cần sử dụng bao nhiêu máy phay để chi phí hoạt động thấp nhất?',
            answer: 26, displayAnswer: '26',
            sol: '$f(x)=4x+0{,}5\\cdot\\dfrac{5408}{x}=4x+\\dfrac{2704}{x}$ đạt GTNN khi $4x^2=2704\\Rightarrow x^2=676\\Rightarrow x=26$.'
        },
        {
            id: 'kt122_sa1_5', ch: 1, src: 'THPT Kon Tum 2024–2025',
            q: 'Cho hàm số $y = f(x)$ có đồ thị như hình vẽ bên dưới. Gọi $M, m$ lần lượt là giá trị lớn nhất và giá trị nhỏ nhất của hàm số $y = f(x)$ trên đoạn $[0;2]$. Giá trị $M + m$ bằng bao nhiêu?',
            diagram: GRAPH_KT_121_C6_SA,
            answer: 0, displayAnswer: '0',
            sol: 'Từ đồ thị trên $[0;2]$: $M = 2,\\; m = -2 \\Rightarrow M + m = 0$.'
        },

        // ===== SỞ GD&ĐT CẦN THƠ 2025–2026 (THPT & GDTX) =====
        {
            id: 'ct_sa1_2', ch: 1, src: 'Sở GD&ĐT Cần Thơ 2025–2026',
            q: 'Hai con tàu $A$ và $B$ đang ở cùng một vĩ tuyến và cách nhau $10$ hải lí. Cả hai đồng thời khởi hành: tàu $A$ chạy về hướng Nam với vận tốc $7$ hải lí/giờ; tàu $B$ chạy về vị trí hiện tại của tàu $A$ với vận tốc $8$ hải lí/giờ. Hỏi sau bao nhiêu giờ khoảng cách giữa hai tàu là ngắn nhất? (Làm tròn kết quả đến hàng phần trăm.)',
            answer: 0.71, displayAnswer: '0,71',
            sol: '$d(t)=\\sqrt{(7t)^2+(10-8t)^2}=\\sqrt{113t^2-160t+100}$ đạt GTNN tại $t=\\dfrac{160}{226}\\approx 0{,}71$ giờ.'
        },
        {
            id: 'ct_sa1_4', ch: 1, src: 'Sở GD&ĐT Cần Thơ 2025–2026',
            q: 'Gọi $M, m$ lần lượt là giá trị lớn nhất và giá trị nhỏ nhất của hàm số $y = x^2\\ln x$ trên đoạn $\\left[\\dfrac{1}{e}; e\\right]$. Tính $2M + m$ (làm tròn đến hàng phần chục).',
            answer: 14.6, displayAnswer: '14,6',
            sol: '$y\'=2x\\ln x+x=0\\Rightarrow x=\\frac{1}{\\sqrt{e}}$. $M=y(e)=e^2,\\; m=y(\\frac{1}{\\sqrt{e}})=-\\frac{1}{2e}\\Rightarrow 2M+m\\approx 14{,}6$.'
        },
        {
            id: 'ct_sa1_6', ch: 1, src: 'Sở GD&ĐT Cần Thơ 2025–2026',
            q: 'Cho hàm số bậc ba $y = f(x)$ có đồ thị như hình vẽ bên dưới. Tính tổng giá trị cực đại và cực tiểu của hàm số $y = f(x)$.',
            diagram: GRAPH_CT_SA6,
            answer: -4, displayAnswer: '-4',
            sol: 'Từ đồ thị: $y_{\\text{CĐ}} = 0$ (tại $x=2$), $y_{\\text{CT}} = -4$ (tại $x=0$). Tổng bằng $0 + (-4) = -4$.'
        },
        {
            id: 'ctg_sa1_3', ch: 1, src: 'Sở GD&ĐT Cần Thơ (GDTX) 2025–2026',
            q: 'Tìm giá trị lớn nhất của hàm số $y = x\\ln x$ trên đoạn $[1;e]$ (làm tròn kết quả đến hàng phần trăm).',
            answer: 2.72, displayAnswer: '2,72',
            sol: '$y\'=\\ln x + 1 > 0$ trên $[1;e]$ nên $\\max_{[1;e]} y = y(e) = e \\approx 2{,}72$.'
        },
        {
            id: 'ctg_sa1_4', ch: 1, src: 'Sở GD&ĐT Cần Thơ (GDTX) 2025–2026',
            q: 'Từ một tấm bìa hình chữ nhật chiều rộng $30\\text{ cm}$, chiều dài $60\\text{ cm}$, người ta cắt ở bốn góc bốn hình vuông cạnh $x\\text{ (cm)}$ và gấp lại thành hộp chữ nhật không nắp. Tìm $x$ để thể tích hộp lớn nhất (làm tròn đến hàng phần trăm).',
            diagram: openBoxNetSVG(),
            answer: 6.34, displayAnswer: '6,34',
            sol: '$V(x)=x(30-2x)(60-2x)=4x^3-180x^2+1800x$ ($0<x<15$). $V\'(x)=0\\Rightarrow x=15-5\\sqrt{3}\\approx 6{,}34$.'
        },

        // ===== THPT BÌNH MINH – VĨNH LONG 2025–2026 =====
        {
            id: 'bm_sa1_2', ch: 1, src: 'THPT Bình Minh – Vĩnh Long 2025–2026',
            q: 'Người ta xây đường nối hai thành phố $A, B$ cách nhau một con sông có cây cầu $EF$ dài $2\\text{ km}$. Biết $A$ cách sông $4\\text{ km}$, $B$ cách sông $22\\text{ km}$ và $HE+KF=6\\text{ km}$ (hình vẽ). Xây cầu tốn $50$ tỷ đồng/km, đường đất liền tốn $1$ tỷ đồng/km. Hỏi chi phí thấp nhất để xây đường theo tuyến $AEFB$ là bao nhiêu tỷ đồng? (Làm tròn đến hàng đơn vị.)',
            diagram: riverBridgeSVG('4 km', '22 km', 'Cầu EF = 2 km'),
            answer: 127, displayAnswer: '127',
            sol: 'Đặt $HE=x,\\; KF=6-x$. $T(x)=100+\\sqrt{16+x^2}+\\sqrt{484+(6-x)^2}\\ge 100+\\sqrt{(4+22)^2+6^2}=100+\\sqrt{712}\\approx 127$ tỷ đồng.'
        },
        {
            id: 'bm_sa1_4', ch: 1, src: 'THPT Bình Minh – Vĩnh Long 2025–2026',
            q: 'Nhà máy $A$ cung cấp cho $B$ tối đa $100$ tấn sản phẩm mỗi tháng. Nếu đặt hàng $x$ tấn thì giá bán mỗi tấn là $P(x)=45-0{,}001x^2$ (triệu đồng), chi phí sản xuất mỗi tấn là $C(x)=\\dfrac{100}{x}+33$ (triệu đồng). Lợi nhuận cao nhất mà bên $A$ thu được là bao nhiêu triệu đồng? (Làm tròn đến hàng đơn vị.)',
            answer: 406, displayAnswer: '406',
            sol: '$L(x)=xP(x)-xC(x)=-0{,}001x^3+12x-100$. $L\'(x)=0\\Rightarrow x=20\\sqrt{10}\\approx 63{,}25\\Rightarrow L_{\\max}=160\\sqrt{10}-100\\approx 406$ triệu.'
        }
    ];

    window.BANK_SA_CH2 = [
        // ===== THPT KON TUM 2024–2025 =====
        {
            id: 'kt121_sa2_2', ch: 2, src: 'THPT Kon Tum 2024–2025',
            q: 'Trong không gian $Oxyz$, cho hai điểm $A(4;2;-1)$ và $B(1;-1;2)$. Điểm $N(a;b;0)$ thuộc mặt phẳng $(Oxy)$ sao cho $A, B, N$ thẳng hàng. Khi đó giá trị $P = a + 2b$ bằng bao nhiêu?',
            answer: 5, displayAnswer: '5',
            sol: '$\\overrightarrow{AB}=(-3;-3;3),\\; \\overrightarrow{AN}=(a-4;b-2;1)=\\frac{1}{3}\\overrightarrow{AB}\\Rightarrow a=3,\\; b=1\\Rightarrow P=5$.'
        },
        {
            id: 'kt121_sa2_4', ch: 2, src: 'THPT Kon Tum 2024–2025',
            q: 'Một chiếc điện thoại đặt trên giá đỡ ba chân có đỉnh $S(0;0;20)$, các chân chạm đất tại $A(0;-6;0),\\; B(3\\sqrt{3};3;0),\\; C(-3\\sqrt{3};3;0)$ (cm). Điện thoại có trọng lượng $2\\text{ N}$, ba lực tác dụng $\\vec{F}_1,\\vec{F}_2,\\vec{F}_3$ dọc theo ba chân có độ lớn bằng nhau. Biết $\\vec{F}_1=(a;b;c)$ (theo $SA$). Giá trị $T = 2a + 5b + 6c$ bằng bao nhiêu?',
            diagram: tripodSVG(),
            answer: -5, displayAnswer: '-5',
            sol: 'Do đối xứng, thành phần $z$ của mỗi lực bằng $-\\frac{2}{3}$. Vì $\\overrightarrow{SA}=(0;-6;-20)$ nên $\\vec{F}_1=\\frac{1}{30}\\overrightarrow{SA}=(0;-\\frac{1}{5};-\\frac{2}{3})\\Rightarrow T=-1-4=-5$.'
        },
        {
            id: 'kt121_sa2_5', ch: 2, src: 'THPT Kon Tum 2024–2025',
            q: 'Trong không gian $Oxyz$, cho hai vectơ $\\vec{u}=(1;2;-2)$ và $\\vec{v}=(1;0;m)$. Giá trị của $m$ (làm tròn đến hàng phần chục) để góc giữa $\\vec{u}$ và $\\vec{v}$ bằng $60^\\circ$ là bao nhiêu?',
            answer: -0.3, displayAnswer: '-0,3',
            sol: '$\\dfrac{1-2m}{3\\sqrt{1+m^2}}=\\dfrac{1}{2}\\Rightarrow 7m^2-16m-5=0\\ (m\\le 0{,}5)\\Rightarrow m=\\dfrac{16-\\sqrt{396}}{14}\\approx -0{,}3$.'
        },
        {
            id: 'kt122_sa2_1', ch: 2, src: 'THPT Kon Tum 2024–2025',
            q: 'Trong không gian $Oxyz$, cho hai vectơ $\\vec{u}=(2;1;1)$ và $\\vec{v}=(1;0;m)$. Giá trị dương của tham số $m$ (làm tròn đến hàng phần trăm) để góc giữa $\\vec{u}$ và $\\vec{v}$ bằng $60^\\circ$ là bao nhiêu?',
            answer: 8.58, displayAnswer: '8,58',
            sol: '$\\dfrac{2+m}{\\sqrt{6}\\sqrt{1+m^2}}=\\dfrac{1}{2}\\Rightarrow m^2-8m-5=0\\ (m>0)\\Rightarrow m=4+\\sqrt{21}\\approx 8{,}58$.'
        },
        {
            id: 'kt122_sa2_3', ch: 2, src: 'THPT Kon Tum 2024–2025',
            q: 'Một chiếc điện thoại đặt trên giá đỡ ba chân có đỉnh $S(0;0;20)$, các chân chạm đất tại $A(0;-6;0),\\; B(3\\sqrt{3};3;0),\\; C(-3\\sqrt{3};3;0)$ (cm). Điện thoại nặng $2\\text{ N}$, ba lực tác dụng dọc ba chân bằng nhau. Biết $\\vec{F}_1=(a;b;c)$ (theo $SA$). Giá trị $T = 3a - 5b - 3c$ bằng bao nhiêu?',
            diagram: tripodSVG(),
            answer: 3, displayAnswer: '3',
            sol: '$\\vec{F}_1=\\frac{1}{30}\\overrightarrow{SA}=(0;-\\frac{1}{5};-\\frac{2}{3})\\Rightarrow T=0-5(-\\frac{1}{5})-3(-\\frac{2}{3})=1+2=3$.'
        },
        {
            id: 'kt122_sa2_6', ch: 2, src: 'THPT Kon Tum 2024–2025',
            q: 'Trong không gian $Oxyz$, cho hai điểm $A(4;2;1)$ và $B(1;-1;2)$. Điểm $N(a;b;0)$ thuộc mặt phẳng $(Oxy)$ sao cho $A, B, N$ thẳng hàng. Khi đó giá trị $P = a + 2b$ bằng bao nhiêu?',
            answer: 17, displayAnswer: '17',
            sol: '$\\overrightarrow{AB}=(-3;-3;1),\\; \\overrightarrow{AN}=(a-4;b-2;-1)=-\\overrightarrow{AB}=(3;3;-1)\\Rightarrow N(7;5;0)\\Rightarrow P=7+10=17$.'
        },

        // ===== SỞ GD&ĐT CẦN THƠ 2025–2026 (THPT & GDTX) =====
        {
            id: 'ct_sa2_3', ch: 2, src: 'Sở GD&ĐT Cần Thơ 2025–2026',
            q: 'Một máy bay đang cất cánh tại vị trí $M$ trong hệ trục $Oxyz$ (đơn vị: km). Biết $OM=12$, góc giữa hình chiếu $ON$ của $OM$ lên $(Oxy)$ với $Oy$ là $\\widehat{NOB}=30^\\circ$ và $\\widehat{MOC}=60^\\circ$ (với $C$ là hình chiếu của $M$ lên $Oz$). Khi đó $\\overrightarrow{OM}=(\\sqrt{3}m;\\, 3n;\\, p)$ với $m,n,p\\in\\mathbb{Z}$. Tính $m+n+p$.',
            answer: 12, displayAnswer: '12',
            sol: '$z=12\\cos 60^\\circ=6=p$, $ON=12\\sin 60^\\circ=6\\sqrt{3}$. $y=ON\\cos 30^\\circ=9=3n\\Rightarrow n=3$, $x=ON\\sin 30^\\circ=3\\sqrt{3}=\\sqrt{3}m\\Rightarrow m=3$. Tổng $3+3+6=12$.'
        },
        {
            id: 'ct_sa2_5', ch: 2, src: 'Sở GD&ĐT Cần Thơ 2025–2026',
            q: 'Trong không gian $Oxyz$, cho hai điểm $A(1;2;-1)$ và $B(-1;4;-5)$. Gọi $G(a;b;c)$ là trọng tâm tam giác $OAB$. Tính giá trị biểu thức $a - b^2 + c$.',
            answer: -6, displayAnswer: '-6',
            sol: '$G(0;2;-2)\\Rightarrow a-b^2+c=0-4-2=-6$.'
        },
        {
            id: 'ctg_sa2_2', ch: 2, src: 'Sở GD&ĐT Cần Thơ (GDTX) 2025–2026',
            q: 'Trong không gian $Oxyz$ (đơn vị: km), radar phát hiện máy bay bay thẳng đều từ $A(800;500;7)$ đến $B(940;550;8)$ trong $10$ phút. Nếu giữ nguyên tốc độ và hướng bay thì sau $10$ phút tiếp theo máy bay ở vị trí $D(x;y;z)$. Tính giá trị biểu thức $x - y + z$.',
            answer: 489, displayAnswer: '489',
            sol: '$\\overrightarrow{BD}=\\overrightarrow{AB}=(140;50;1)\\Rightarrow D(1080;600;9)\\Rightarrow x-y+z=1080-600+9=489$.'
        },
        {
            id: 'ctg_sa2_6', ch: 2, src: 'Sở GD&ĐT Cần Thơ (GDTX) 2025–2026',
            q: 'Trong không gian $Oxyz$, cho hai điểm $A(1;2;-1)$ và $B(-1;4;-5)$. Gọi $G(a;b;c)$ là trọng tâm tam giác $OAB$. Tính giá trị biểu thức $a + b - c$.',
            answer: 4, displayAnswer: '4',
            sol: '$G(0;2;-2)\\Rightarrow a+b-c=0+2-(-2)=4$.'
        },

        // ===== THPT BÌNH MINH – VĨNH LONG 2025–2026 =====
        {
            id: 'bm_sa2_1', ch: 2, src: 'THPT Bình Minh – Vĩnh Long 2025–2026',
            q: 'Trong hệ $Oxyz$ (đơn vị: m, mặt đất là $(Oxy)$), chim mẹ đậu trên $(Oyz)$ cách $Oy$ và $Oz$ lần lượt $10\\text{ m}$ và $3\\text{ m}$; chim con ở $C(-1;-2;4)$. Trên mặt đất có hai con giun có hoành độ đều bằng $3$ và tung độ lần lượt là $-1$ và $6$. Chim mẹ cần bắt một con giun mang cho chim con, hỏi quãng đường ngắn nhất chim mẹ có thể đi là bao nhiêu mét? (Làm tròn đến chữ số thập phân thứ nhất.)',
            answer: 16.9, displayAnswer: '16,9',
            sol: 'Chim mẹ $M(0;3;10)$, hai giun $W_1(3;-1;0),\\; W_2(3;6;0)$. $MW_1+W_1C=\\sqrt{125}+\\sqrt{33}\\approx 16{,}9\\text{ m}$; $MW_2+W_2C=\\sqrt{118}+\\sqrt{96}\\approx 20{,}7\\text{ m}$. Chọn $16{,}9$.'
        },
        {
            id: 'bm_sa2_3', ch: 2, src: 'THPT Bình Minh – Vĩnh Long 2025–2026',
            q: 'Hai drone xuất phát từ $O$: chiếc thứ nhất đến điểm cách $O$ $2{,}5\\text{ km}$ về phía Nam, $1{,}5\\text{ km}$ về phía Đông, cao $60\\text{ m}$; chiếc thứ hai đến điểm cách $O$ $3\\text{ km}$ về phía Bắc, $2{,}5\\text{ km}$ về phía Tây, cao $40\\text{ m}$. Tìm vị trí trên mặt đất để tổng khoảng cách tới hai drone nhỏ nhất. Vị trí cách $O$ $a\\text{ km}$ hướng Bắc và $b\\text{ km}$ hướng Tây. Tính $a + b$.',
            answer: 1.7, displayAnswer: '1,7',
            sol: 'Đặt $Ox$ hướng Bắc, $Oy$ hướng Đông, $Oz$ thẳng đứng: $A(-2{,}5;1{,}5;0{,}06),\\; B(3;-2{,}5;0{,}04)$. Phản xạ $B\'(3;-2{,}5;-0{,}04)$: đoạn $AB\'$ cắt $(Oxy)$ tại $M(0{,}8;-0{,}9;0)\\Rightarrow a=0{,}8,\\; b=0{,}9\\Rightarrow a+b=1{,}7$.'
        }
    ];
})();
